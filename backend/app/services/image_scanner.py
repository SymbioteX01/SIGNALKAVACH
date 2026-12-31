"""Safe image validation, OpenCV QR decoding, and optional Tesseract OCR."""

import io
import os
import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

# Protect against decompression bombs on low-RAM CPU hosts.
Image.MAX_IMAGE_PIXELS = 16_000_000
MAX_IMAGE_DIMENSION = 4096

ALLOWED_EXTENSIONS = frozenset({".png", ".jpg", ".jpeg", ".webp"})
ALLOWED_MIME_TYPES = frozenset({"image/png", "image/jpeg", "image/webp"})
ALLOWED_PIL_FORMATS = frozenset({"PNG", "JPEG", "WEBP"})


class ImageValidationError(ValueError):
    """Raised when an uploaded image fails security or format validation."""


def _matches_magic_bytes(data: bytes) -> bool:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return True
    if data.startswith(b"\xff\xd8\xff"):
        return True
    if len(data) >= 12 and data[0:4] == b"RIFF" and data[8:12] == b"WEBP":
        return True
    return False


def validate_image_upload(
    filename: str | None,
    content_type: str | None,
    data: bytes,
    max_bytes: int,
) -> tuple[str, int, int, str]:
    """Validate uploaded bytes and return (image_format, width, height, safe_extension)."""
    if not data:
        raise ImageValidationError("Uploaded image file is empty.")
    if len(data) > max_bytes:
        raise ImageValidationError(
            f"Image exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB."
        )

    # Strip directory components to prevent path traversal.
    safe_name = Path(filename or "upload.png").name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ImageValidationError("Unsupported image extension. Allowed: PNG, JPG, JPEG, WEBP.")

    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise ImageValidationError("Unsupported image MIME type. Allowed: PNG, JPEG, WEBP.")

    if not _matches_magic_bytes(data):
        raise ImageValidationError("File signature does not match a valid PNG, JPEG, or WebP image.")

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            fmt = (img.format or "").upper()
            width, height = img.size
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ImageValidationError("Uploaded file could not be decoded as a safe image.") from exc

    if fmt not in ALLOWED_PIL_FORMATS:
        raise ImageValidationError("Unsupported decoded image format.")
    if width <= 0 or height <= 0 or width > MAX_IMAGE_DIMENSION or height > MAX_IMAGE_DIMENSION:
        raise ImageValidationError(
            f"Image dimensions must be between 1 and {MAX_IMAGE_DIMENSION} pixels."
        )

    normalized_ext = ".jpg" if fmt == "JPEG" else f".{fmt.lower()}"
    return fmt, width, height, normalized_ext


def decode_qr_payloads(image_bytes: bytes, safe_ext: str) -> list[str]:
    """Decode QR payloads from validated image bytes using a controlled temp file."""
    with tempfile.TemporaryDirectory(prefix="kavach_qr_") as tmp_dir:
        tmp_path = Path(tmp_dir) / f"{uuid.uuid4().hex}{safe_ext}"
        try:
            tmp_path.write_bytes(image_bytes)
            mat = cv2.imread(str(tmp_path), cv2.IMREAD_COLOR)
            if mat is None:
                arr = np.frombuffer(image_bytes, dtype=np.uint8)
                mat = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if mat is None:
                raise ImageValidationError("OpenCV could not read the uploaded image.")

            detector = cv2.QRCodeDetector()
            payloads: list[str] = []

            ok, decoded_info, _points, _straight = detector.detectAndDecodeMulti(mat)
            if ok and decoded_info:
                payloads.extend([text.strip() for text in decoded_info if text and text.strip()])

            if not payloads:
                single_text, _pts, _sq = detector.detectAndDecode(mat)
                if single_text and single_text.strip():
                    payloads.append(single_text.strip())

            # Deduplicate while preserving order.
            return list(dict.fromkeys(payloads))
        finally:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)


def locate_tesseract() -> str | None:
    """Locate Tesseract executable without modifying system state."""
    on_path = shutil.which("tesseract")
    if on_path:
        return on_path
    win_default = Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe")
    if os.name == "nt" and win_default.exists():
        return str(win_default)
    return None


def run_ocr_if_available(
    image_bytes: bytes,
    safe_ext: str,
) -> tuple[str, str, str | None]:
    """Extract text via local Tesseract if installed; otherwise fail honestly.

    Returns (ocr_status, extracted_text, ocr_note).
    """
    tesseract_exe = locate_tesseract()
    if not tesseract_exe:
        return (
            "unavailable",
            "",
            "Tesseract OCR is not installed on this host. Screenshot metadata was validated safely, "
            "but no text extraction was performed.",
        )

    with tempfile.TemporaryDirectory(prefix="kavach_ocr_") as tmp_dir:
        tmp_path = Path(tmp_dir) / f"{uuid.uuid4().hex}{safe_ext}"
        try:
            tmp_path.write_bytes(image_bytes)
            completed = subprocess.run(
                [tesseract_exe, str(tmp_path), "stdout", "--oem", "3", "--psm", "6"],
                capture_output=True,
                text=True,
                timeout=15,
                check=False,
                shell=False,
            )
            if completed.returncode != 0:
                return ("failed", "", "OCR engine returned a non-zero exit status.")
            return ("available", completed.stdout.strip()[:4000], None)
        except subprocess.TimeoutExpired:
            return ("failed", "", "OCR processing timed out after 15 seconds.")
        finally:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
