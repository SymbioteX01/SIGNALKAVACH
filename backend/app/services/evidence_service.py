"""Safe evidence file validation, SHA-256 integrity hashing, and ReportLab PDF generation."""

import hashlib
import io
import json
import re
import uuid
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.entities import IncidentRecord, ScanRecord

ALLOWED_EVIDENCE_EXTENSIONS = frozenset({".png", ".jpg", ".jpeg", ".webp", ".pdf", ".txt"})
ALLOWED_EVIDENCE_MIMES = frozenset(
    {
        "image/png",
        "image/jpeg",
        "image/webp",
        "application/pdf",
        "text/plain",
    }
)


class EvidenceValidationError(ValueError):
    """Raised when an evidence upload fails security or format validation."""


def _sanitize_display_name(raw_name: str | None) -> str:
    cleaned = Path(raw_name or "evidence.bin").name
    cleaned = re.sub(r"[\x00-\x1f\x7f<>:\"/\\|?*]", "_", cleaned).strip()
    return (cleaned or "evidence.bin")[:200]


def _check_evidence_signature(ext: str, data: bytes) -> None:
    if ext == ".png" and not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise EvidenceValidationError("File signature does not match a PNG image.")
    if ext in {".jpg", ".jpeg"} and not data.startswith(b"\xff\xd8\xff"):
        raise EvidenceValidationError("File signature does not match a JPEG image.")
    if ext == ".webp" and not (len(data) >= 12 and data[0:4] == b"RIFF" and data[8:12] == b"WEBP"):
        raise EvidenceValidationError("File signature does not match a WebP image.")
    if ext == ".pdf" and not data.startswith(b"%PDF-"):
        raise EvidenceValidationError("File signature does not match a PDF document.")
    if ext == ".txt":
        if b"\x00" in data:
            raise EvidenceValidationError("Text evidence must not contain binary null bytes.")
        try:
            data.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise EvidenceValidationError("Text evidence must be valid UTF-8.") from exc


def store_evidence_safely(
    storage_dir: str,
    filename: str | None,
    content_type: str | None,
    data: bytes,
    max_bytes: int,
) -> tuple[str, str, str, int, str]:
    """Validate, SHA-256 hash, and write immutable evidence bytes under a random UUID filename.

    Returns (original_filename, stored_filename, mime_type, size_bytes, sha256_hash).
    """
    if not data:
        raise EvidenceValidationError("Evidence file is empty.")
    if len(data) > max_bytes:
        raise EvidenceValidationError(
            f"Evidence exceeds maximum size of {max_bytes // (1024 * 1024)} MB."
        )

    display_name = _sanitize_display_name(filename)
    ext = Path(display_name).suffix.lower()
    if ext not in ALLOWED_EVIDENCE_EXTENSIONS:
        raise EvidenceValidationError(
            "Unsupported evidence extension. Allowed: PNG, JPG, JPEG, WEBP, PDF, TXT."
        )

    normalized_mime = (content_type or "application/octet-stream").split(";", 1)[0].strip().lower()
    if normalized_mime not in ALLOWED_EVIDENCE_MIMES:
        raise EvidenceValidationError("Unsupported evidence MIME type.")

    _check_evidence_signature(ext, data)

    sha256_hex = hashlib.sha256(data).hexdigest()
    stored_name = f"{uuid.uuid4().hex}{ext}"

    root = Path(storage_dir).resolve()
    root.mkdir(parents=True, exist_ok=True)
    destination = (root / stored_name).resolve()
    if destination.parent != root:
        raise EvidenceValidationError("Invalid storage destination resolved.")

    # Never overwrite existing evidence files.
    with destination.open("xb") as handle:
        handle.write(data)

    return display_name, stored_name, normalized_mime, len(data), sha256_hex


def _safe_para(text: str, style: ParagraphStyle) -> Paragraph:
    return Paragraph(escape(str(text)), style)


def generate_incident_pdf(incident: IncidentRecord, related_scan: ScanRecord | None) -> bytes:
    """Render a clean, readable incident & evidence preservation report using ReportLab."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=16 * mm,
        leftMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"SIGNALKAVACH Report {incident.reference}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "KavachTitle",
        parent=styles["Heading1"],
        fontSize=17,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4,
    )
    heading_style = ParagraphStyle(
        "KavachHeading",
        parent=styles["Heading2"],
        fontSize=11,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "KavachBody",
        parent=styles["BodyText"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
    )
    label_style = ParagraphStyle(
        "KavachLabel",
        parent=body_style,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor("#0F172A"),
    )
    mono_style = ParagraphStyle(
        "KavachMono",
        parent=styles["BodyText"],
        fontName="Courier",
        fontSize=7.2,
        leading=9.5,
        textColor=colors.HexColor("#0F172A"),
    )
    note_style = ParagraphStyle(
        "KavachNote",
        parent=styles["BodyText"],
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#475569"),
    )

    story = []
    story.append(_safe_para(f"SIGNALKAVACH — Incident Report ({incident.reference})", title_style))
    story.append(_safe_para("Stop the scam before the money moves. · NIRMAAN 2027 Foundation Build", note_style))
    story.append(Spacer(1, 8))

    # Incident Metadata Table
    meta_rows = [
        [_safe_para("Reference", label_style), _safe_para(incident.reference, body_style),
         _safe_para("Status", label_style), _safe_para(incident.status, body_style)],
        [_safe_para("Severity", label_style), _safe_para(incident.severity, body_style),
         _safe_para("Category", label_style), _safe_para(incident.category, body_style)],
        [_safe_para("Created (UTC)", label_style), _safe_para(incident.created_at.isoformat(), body_style),
         _safe_para("Amount", label_style), _safe_para(incident.amount_label or "Not specified", body_style)],
    ]
    meta_table = Table(meta_rows, colWidths=[30 * mm, 60 * mm, 26 * mm, 60 * mm])
    meta_table.setStyle(
        TableStyle(
            [
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(meta_table)

    story.append(_safe_para("Incident Summary (User-Provided)", heading_style))
    story.append(_safe_para(incident.summary, body_style))

    # Related Scan & Risk Assessment
    story.append(_safe_para("Related Risk Assessment", heading_style))
    if related_scan is None:
        story.append(_safe_para("No automated scan record is linked to this incident.", body_style))
    else:
        explanation_summary = ""
        try:
            exp_obj = json.loads(related_scan.explanation_json or "{}")
            explanation_summary = str(exp_obj.get("content", {}).get("plain_summary", ""))
        except json.JSONDecodeError:
            explanation_summary = ""
        story.append(
            _safe_para(
                f"Scan ID: {related_scan.id} | Input: {related_scan.input_type} | "
                f"Risk Score: {related_scan.risk_score}/100 ({related_scan.risk_level}) | "
                f"Rules: v{related_scan.rule_version} | Authority: {related_scan.scoring_authority}",
                body_style,
            )
        )
        if explanation_summary:
            story.append(Spacer(1, 3))
            story.append(_safe_para(explanation_summary, body_style))

        if related_scan.indicators:
            story.append(Spacer(1, 5))
            ind_rows = [[
                _safe_para("ID", label_style),
                _safe_para("Severity", label_style),
                _safe_para("Pts", label_style),
                _safe_para("Evidence", label_style),
            ]]
            for ind in related_scan.indicators:
                ind_rows.append([
                    _safe_para(ind.indicator_id, mono_style),
                    _safe_para(ind.severity, body_style),
                    _safe_para(f"+{ind.applied_contribution}", body_style),
                    _safe_para(ind.matched_evidence[:140], body_style),
                ])
            ind_table = Table(ind_rows, colWidths=[32 * mm, 24 * mm, 16 * mm, 104 * mm])
            ind_table.setStyle(
                TableStyle(
                    [
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("PADDING", (0, 0), (-1, -1), 4),
                    ]
                )
            )
            story.append(ind_table)

    # Evidence Inventory
    story.append(_safe_para("Evidence Inventory & SHA-256 Digests", heading_style))
    if not incident.evidence_files:
        story.append(_safe_para("No evidence files uploaded yet.", body_style))
    else:
        ev_rows = [[
            _safe_para("Filename", label_style),
            _safe_para("Bytes", label_style),
            _safe_para("SHA-256 Digest", label_style),
        ]]
        for ev in incident.evidence_files:
            ev_rows.append([
                _safe_para(ev.original_filename, body_style),
                _safe_para(str(ev.size_bytes), body_style),
                _safe_para(ev.sha256_hash, mono_style),
            ])
        ev_table = Table(ev_rows, colWidths=[58 * mm, 20 * mm, 98 * mm])
        ev_table.setStyle(
            TableStyle(
                [
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        story.append(ev_table)

    # Timeline
    story.append(_safe_para("Incident Timeline", heading_style))
    tl_rows = [[_safe_para("Timestamp (UTC)", label_style), _safe_para("Event", label_style)]]
    for evt in incident.events:
        tl_rows.append([
            _safe_para(evt.created_at.isoformat(timespec="seconds"), mono_style),
            _safe_para(evt.description, body_style),
        ])
    tl_table = Table(tl_rows, colWidths=[48 * mm, 128 * mm])
    tl_table.setStyle(
        TableStyle(
            [
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(tl_table)

    # Official Response Steps
    story.append(_safe_para("Recommended Response Actions", heading_style))
    for step in (
        "1. Contact your bank or payment provider immediately and share the transaction reference ID.",
        "2. Call the Indian national cybercrime helpline: 1930.",
        "3. File an official complaint at https://cybercrime.gov.in.",
        "4. Preserve original SMS messages, payment screenshots, and this report without altering files.",
    ):
        story.append(_safe_para(step, body_style))

    # Mandatory Disclaimers
    story.append(_safe_para("Important Limitations & Disclaimers", heading_style))
    story.append(
        _safe_para(
            "SIGNALKAVACH is an advisory security tool, not a bank or law-enforcement authority. "
            "No complaints are filed automatically with police or financial institutions. "
            "Risk scores represent additive deterministic rule weights, not statistical probabilities of fraud. "
            "SHA-256 digests confirm file integrity relative to the recorded upload digest only; they do not "
            "prove the original sender identity, legal admissibility, or truthfulness of submitted evidence.",
            note_style,
        )
    )

    doc.build(story)
    return buffer.getvalue()
