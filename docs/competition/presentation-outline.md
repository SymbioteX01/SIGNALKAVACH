# SIGNALKAVACH — NIRMAAN 2027 Presentation Outline

**Tagline:** Stop the scam before the money moves.  
**Team / Institution:** Solo Developer · G.H. Raisoni College of Engineering and Management, Pune.

---

## Slide Structure (12 Slides)

1. **Title:** SIGNALKAVACH — Explainable Digital Payment Fraud Prevention & Response.
2. **The Problem:** Urgent SMS coercion, impersonation, deceptive links, and misleading QR codes pressure students, individuals, and small merchants into irreversible transfers.
3. **Existing Gap:** Most tools only inspect URLs or offer opaque black-box chatbot answers with no pre-payment pause or structured post-fraud evidence workflow.
4. **Proposed Solution:** One cohesive workflow: **DETECT → EXPLAIN → PREVENT → RESPOND**.
5. **Architecture:** Lightweight modular monolith (React 18 + FastAPI + SQLAlchemy/SQLite→PostgreSQL + OpenCV QR + ReportLab PDF + optional Claude adapter with local fallback).
6. **Technology Choices & Why:** CPU-only friendly (8 GB RAM laptop), strict TypeScript + Pydantic v2, SSRF-safe lexical URL parsing, zero unnecessary microservices.
7. **Core Innovation:**
   - Deterministic, capped, non-probabilistic risk scoring (`0–100`) immune to LLM hallucination or prompt injection.
   - Negation-guarded rules preventing false positives on safety advisories ("never share your OTP").
   - Immutable SHA-256 evidence digests + ReportLab PDF case export aligned with Indian `1930` / `cybercrime.gov.in` response steps.
8. **Live Demonstration:** Walkthrough of the 5 synthetic scenarios (see `demo-script.md`).
9. **Testing & Security Verification:** **49 backend tests** (`pytest`), **10 frontend tests** (`vitest`), `ruff check` clean, `npm audit: 0 vulnerabilities`, negative SQLi/XSS/SSRF/upload/prompt-injection/rate-limit tests.
10. **Impact & Users:** Accessible, plain-language warning interface usable even when external AI providers or banks are unreachable.
11. **Honest Limitations:** Prototype uses a `local-demo-profile` without multi-user auth; risk score is additive (not fraud probability); OCR requires Tesseract on host; no real banking/UPI interception.
12. **Future Roadmap:** Authenticated multi-tenant accounts, PostgreSQL deployment with object-storage evidence vaults, multilingual UI (Hindi/Marathi), and evaluated ML secondary classifier once a consented real-world dataset is sourced.

---

## Judge Technical Q&A Prep

- **Q: Is the risk score a probability of fraud?**  
  *A: No. It is a deterministic, capped sum of calibrated rule weights (`0–100`). `is_probability` is explicitly `false` and `statistical_confidence` is `null` until an audited real-world dataset is evaluated.*
- **Q: What if someone embeds prompt injection inside a scam SMS?**  
  *A: Claude has zero authority over `risk_score` or `risk_level`. User text is PII-redacted and isolated inside `<untrusted_evidence>` delimiters, and malformed outputs fall back to local deterministic explanations.*
- **Q: Does scanning a malicious URL visit the attacker's server?**  
  *A: Never. `url_parser.py` performs pure lexical parsing with zero outbound network or DNS requests (SSRF-safe).*
- **Q: Do SHA-256 hashes prove a screenshot isn't forged?**  
  *A: No. They confirm integrity relative to the recorded upload digest only—not original sender identity or legal admissibility.*
- **Q: Do you intercept live UPI payments?**  
  *A: No. The payment protection screen is explicitly labelled as a preventive simulation to demonstrate the stop-and-check UX.*
