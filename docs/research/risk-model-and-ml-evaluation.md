# Risk Model & ML Evaluation Policy (Mission 05)

## Active Scoring Authority

`deterministic-rules-v1` (`RISK_MODEL_VERSION = 1.0.0`, `RULE_ENGINE_VERSION = 1.0.0`)

SIGNALKAVACH computes an **additive indicator score (`0–100`)**, **not** a statistical probability of fraud.

### Severity Bands

| Score Range | Classification | Meaning |
| --- | --- | --- |
| `0–24` | `LOW` | Few or no configured indicators matched (does **not** guarantee safety) |
| `25–49` | `MEDIUM` | Caution indicators matched; independently verify recipient |
| `50–74` | `HIGH` | Multiple strong warning indicators; pause before paying |
| `75–100` | `CRITICAL` | Severe scam cues (e.g., OTP/PIN request + coercion + suspicious link) |

### Anti-Inflation Safeguards

- Duplicate `indicator_id` findings are removed before summation.
- Per-category contribution caps prevent clusters of related lexical flags (for example, multiple `suspicious_url` flags capping at `30` points) from pushing scores to `100` artificially.
- Indicators are sorted highest-severity-first so caps preserve the strongest evidence.
- A lone `LOW` or `MEDIUM` indicator cannot exceed `49` (`MEDIUM`).

---

## ML Classifier Decision

Per Mission 05 engineering rules:
- No credible, consented, real-world labeled Indian digital payment fraud corpus is bundled in this repository.
- Training a `scikit-learn` classifier on a tiny hand-written synthetic dataset would yield misleadingly high metrics and risk data leakage.
- Therefore, `statistical_confidence` is explicitly returned as `null`, no fabricated precision/recall/F1 numbers are reported, and the deterministic rule engine remains the authoritative scorer.
- When a properly sourced, audited dataset becomes available, `backend/app/engines/ml/` can train an evaluated offline classifier (with strict train/test split, confusion matrix, and provenance logging) strictly as a secondary signal.
