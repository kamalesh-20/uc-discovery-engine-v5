# Urban Company India: V5 Golden Set QA Score Report

**Generated:** 02 Dec 2026, 10:20 IST  
**Dataset:** `UC_Discovery_DB` (`ai_evidence_log`, `prompt_fix_version = v5_golden`)  
**Sample Size:** 30 scored / 30 total (0 unlabeled)

---

## 1. Executive Scorecard

| Metric | Score | Percentage | Status |
| :--- | :---: | :---: | :--- |
| **Overall Strict Exact Match** | 20 / 30 | 66.7% | BELOW_TARGET (< 85%) |
| **Overall Vertical Accuracy** | - | 80% | Diagnostic |
| **Overall Theme Accuracy** | - | 83.3% | Diagnostic |
| **Accepted Signals Exact Match (`structured_signals`)** | 17 / 20 | 85% | PASS (>= 85%) |
| **Accepted Signals Vertical / Theme** | 18 / 18 | 90% / 90% | Strategy Feed |
| **Rejected Pool True-Negative Rate (`ai_evidence_log`)** | 7 / 10 | 70% | 3 false-negative drops |
| **Effective Pipeline Accuracy (Accepted Exact + True Neg)** | 24 / 30 | 80% | End-to-End Decision Quality |

---

## 2. Failure Taxonomy Breakdown

| Failure Type | Count | Share (%) |
| :--- | :---: | :---: |
| `exact_match` | 20 | 66.7% |
| `vertical_misclassification` | 2 | 6.7% |
| `theme_misclassification` | 2 | 6.7% |
| `both_misclassified` | 3 | 10% |
| `false_negative_drop` | 3 | 10% |

---

## 3. Mismatch Audit Log (10 Rows)

| # | Record ID | Human Label (Vertical \| Theme) | AI Label (Vertical \| Theme) | Failure Type |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `indian_forums_gk46sm` | multi_category | other | multi_category | quality_hygiene_gap | `theme_misclassification` |
| 2 | `social_in_x4d8l0` | multi_category | other | unknown | other | `vertical_misclassification` |
| 3 | `social_in_n7cwsh` | unknown | other | cleaning_pest | pre_booking_clarity_onboarding | `both_misclassified` |
| 4 | `social_in_mz9441` | unknown | support_resolution_failure | unknown | support_resolution_failure | `false_negative_drop` |
| 5 | `reddit_in_c0681w` | cleaning_pest | pricing_upsell_shock | cleaning_pest | pricing_upsell_shock | `false_negative_drop` |
| 6 | `playstore_in_33bfaf33-4c35-4363-be3c-3cb72596ba5e` | unknown | quality_hygiene_gap | cleaning_pest | quality_hygiene_gap | `false_negative_drop` |
| 7 | `youtube_in_Ugx4teyOqQfECXLjq_14AaABAg` | mens_grooming | other | unknown | pricing_upsell_shock | `both_misclassified` |
| 8 | `reddit_in_6w8rx5` | multi_category | pricing_upsell_shock | cleaning_pest | pricing_upsell_shock | `vertical_misclassification` |
| 9 | `social_in_qe0ks7` | unknown | other | cleaning_pest | pre_booking_clarity_onboarding | `both_misclassified` |
| 10 | `reddit_in_gwyz3m` | makeup_events | other | makeup_events | pre_booking_clarity_onboarding | `theme_misclassification` |
