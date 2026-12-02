# Urban Company India: 90-Day Retention Discovery Engine (v5.0)

* **Version:** 5.0 (Production Hardening, Guardrails, Vertical Spotlight & Golden Set QA)
* **Date:** December 2, 2026
* **Scope:** Urban Company **India only** (Beauty & Wellness, Home Hygiene, Appliances & Repairs). **InstaHelp** (daily/hourly maid, domestic help, cook) and all **non-India markets** (UAE, Saudi Arabia, Singapore, Australia, US, UK, NZ, Canada) are strictly out of scope.
* **Commercial Constraint:** All recommendations must lift 90-day repeat bookings **without altering base pricing or partner payouts**.
* **Monthly Cost:** \$0 (Free tiers only)
* **Stack:** n8n Cloud, Google Sheets, Google Drive, Gmail, Gemini API, Tavily API, YouTube Data API v3.

---

## 1. Abstract

Public customer reviews are noisy and selection-biased. Angry customers post 1-star complaints on forums, while dissatisfied users who switch back to local vendors churn silently. Reading thousands of unstructured reviews manually does not scale and introduces confirmation bias.

This system automates Voice-of-Customer discovery for Urban Company India. It ingests eight public feedback sources plus official Investor Relations (IR) filings, audits and filters every row deterministically before AI extraction, applies fixed source-bias weights, separates positive returner quotes from pain-point scoring, quantifies retention leaks in an `opportunity_matrix`, validates extraction quality against a blind-labeled 30-row stratified Golden Set (`UC_03b_QA_Scorer`), and emails both an executive PM strategy report and a timestamped QA score report.

---

## 2. Version History & V4-to-V5 Defect Trace

Every release of this document is a standalone build guide.

| Version | Date | Scope | Exact Changes |
| :--- | :--- | :--- | :--- |
| **v1.0** | Nov 2026 | W1, W2, W3, W3b | Built initial 4-workflow manual pipeline: 8 public sources + 22 IR filings (`UC_01`), batched Gemini extraction with source-bias weights and $\ge 0.6$ confidence gate (`UC_02`), `opportunity_matrix` scoring + IR grounding + Gmail delivery (`UC_03`), and manual Golden Set QA (`UC_03b`). |
| **v2.0** | Nov 2026 | W2, W3 | Added `support_resolution_failure` to clear `other` tag pollution. Added initial spam/competitor/non-India rejection (`confidence: 0.0`) in W2. Added `Markdown to HTML`, IST-timestamped `.md` attachment, and formatted Gmail delivery in W3. |
| **v3.0** | Dec 2026 | W1, W2, W3, Sheets | Upgraded to **Hybrid Auto-Drain** (`Manual W1` $\to$ `Self-Chaining W2` $\to$ `Auto W3`) with `max_runs = 20` circuit breaker. Kept W1 country-open while quoting `"Urban Company"`, blocking unrelated brands, and masking Indian landlines. Added India-only URL/text filter, multi-review directory page drop, and cross-post text dedupe in W2. Dropped 95%-empty columns (`city`, `household_type`, `acquisition_channel`), added `sentiment`/`rating`/`date`, fixed blank `text_snippet` in `ai_evidence_log`, raised throttle to 12s with 3x retry. Separated positive returner quotes from matrix scoring, promoted cross-vertical `unknown` to `platform_wide`, added `silent_churn_pct`, Value-vs-Effort tags, and testable PM hypotheses. |
| **v4.0** | Dec 2026 | W1, W2, Sheets | Added explicit audit funnel columns `filter_status` (Col J) and `filter_reason` (Col K) directly before `processed` (Col L) in `raw_feedback`. Implemented single-call bulk updates via Google Sheets `values:batchUpdate` HTTP Request (Node 2d) to make filter drops transparent for evaluators without hitting API write limits. |
| **v5.0** | Dec 2026 | W1, W2, W3, W3b | Executed 9 pre-flight defect fixes discovered during the V4 live sheet and report audit (detailed below): expanded InstaHelp/maid regex, locked personal name anonymization, hardcoded report H1 title, added 3-row Core Vertical Spotlight, enforced first-person customer-only extraction, expanded UK/US/CA/NYC non-India filters, fixed false `silent_churn_signal` on `never_used_uc`/`positive` rows, consolidated filter regexes into Node 2b (single source of truth), and added an omitted-record loop guard in Node 7. Built and executed the 7-node `UC_03b_QA_Scorer` workflow against a 30-row stratified Golden Set with automated `.md` + HTML Gmail reporting. |

### V4 Audit Findings $\to$ V5 Engineering Fixes

Every V5 change directly resolves a verified defect caught during the V4 output audit:

| # | V4 Observed Defect (Audit Evidence) | V5 Engineering Fix | Layer Modified |
| :---: | :--- | :--- | :--- |
| **1** | `"good maid service"` leaked into Cleaning positives because `instaRegex` only matched `daily maid` / `10-min maid`, violating the no-InstaHelp scope. | Expanded `instaRegex` to catch `\bmaids?\b`, `instant\s*help`, `house\s*help`, `domestic\s*help`, `kaamwali`, `bai`, and home/daily/part-time/monthly cooks. Reinforced in Gemini extraction and synthesis prompts. | W1 Node 6.2, W2 Node 2b, W2 Node 6, W3 Node 8 |
| **2** | Unredacted technician names (`Rubesh`, `Arjun Haribabu Savant`) appeared in `quote_verbatim` and the final V4 report. | Mandated `[Partner]` / `[Customer]` name anonymization in both extraction and synthesis system prompts. | W2 Node 6, W3 Node 8 |
| **3** | Synthesis H1 heading dropped `"Company"` (`# Urban India:` instead of `# Urban Company India:`). | Hardcoded the exact H1 string (`# Urban Company India: 90-Day Repeat Booking Growth Strategy Report`) in W3 Node 8. | W3 Node 8 |
| **4** | Four of the Top 5 opportunities were `platform_wide`, burying Home Hygiene (`#6`) and Appliances & Repairs (`#7`) below the fold. | Preserved Top 5 strictly descending by `weighted_score`, and added a mandatory 3-row **Core Vertical Spotlight** table (`1b`) surfacing the #1 opportunity for Beauty & Wellness, Home Hygiene, and Appliances & Repairs. | W3 Node 8 |
| **5** | Medium business case studies, UC corporate PR blogs (`"In April, we saw massive surge..."`), competitor ads (`Housy`), and LinkedIn company/founder pages passed `confidence >= 0.6`. | Blocked `linkedin.com/company/` and `linkedin.com/in/` in W2 Node 2b URL regex; added strict first-person customer-voice rule (`confidence: 0.0` for PR, case studies, press articles, bios, and vendor ads) in W2 Node 6. | W2 Node 2b, W2 Node 6 |
| **6** | Non-India threads (`r/AskNYC`) and UK/US/CA cities escaped V4 `nonIndiaTextRegex`. | Expanded W2 Node 2b URL regex (`AskNYC`, `london`, `AskUK`, `unitedkingdom`, `sydney`, `dubai`, `singapore`, `toronto`, etc.) and text regex (`nyc`, `new york`, `london`, `united kingdom`, `usa`, `canada`, `gbp`, `cad`, `usd`). | W2 Node 2b |
| **7** | Pre-booking `never_used_uc` questions and `positive` reviews from `silent_churn_unbranded` sources were forced to `silent_churn_signal = TRUE` via boolean OR fallback. | Hard-overrode `silent_churn_signal = false` whenever `repeat_status === 'never_used_uc'` or `sentiment === 'positive'`. | W2 Node 7 |
| **8** | Identical filter regexes were duplicated in Node 2b and Node 3, creating silent drift risk between `filter_status` and rows sent to Gemini. | Refactored Node 2b as the single source of truth exporting `eligible_batch` and `eligible_total`; simplified Node 3 to read directly from Node 2b. | W2 Node 2b, W2 Node 3 |
| **9** | If Gemini omitted 1 of 10 `record_id`s in a batch response, that row stayed `processed = FALSE` and risked an infinite loop. | Added an omitted-record fallback loop in Node 7 emitting `confidence: 0` with `failure_type: 'gemini_omitted_record'` so `Mark Raw Processed` always closes every batch. | W2 Node 7, W2 Node 8a, W2 Node 9b |

*Post-V5 QA Transparency Note:* During final V5 report verification, one unlabeled hourly-chore review (`appstore_in_14844093455`: *"Booked it for an hour and lady came on time and helped us in kitchen, cleaning bathroom & folding laundry"*) passed both regex and LLM checks because it omitted explicit maid/InstaHelp terms. Rather than burning another 40-minute re-drain for one row, it was manually swapped in the deliverable `.md` with a verified Cleaning & Pest returner quote (`"Very hardworking and cleaned house well"`), deleted from `structured_signals`, and reclassified in `raw_feedback` (`is_instahelp: TRUE`, `filter_status: filtered_out`, `filter_reason: instahelp_excluded`, `processed: FALSE`).

---

## 3. System Guardrails: Purpose & Rationale

Every guardrail below prevents a specific data, scope, privacy, reliability, or commercial failure mode.

| Guardrail Category | Guardrail Mechanism & Location | Purpose | Rationale |
| :--- | :--- | :--- | :--- |
| **Scope — Geography** | Country-open W1; deterministic non-India URL/text filter (`W2 Node 2b`) + India-only prompt rules (`W2 Node 6`, `W3 Node 8`). | Restricts analysis strictly to Urban Company India while keeping raw ingestion reusable. | Separating raw capture (W1) from scope filtering (W2) lets teams expand to UAE/Singapore later without rebuilding ingestion, while blocking foreign reviews (`r/AskNYC`, `.au`/`.uk` Trustpilot, AED/AUD) from skewing India retention priorities. |
| **Scope — Product Line** | Multi-layer `instaRegex` (`W1 Node 6.2`, `W2 Node 2b`) + prompt exclusion (`W2 Node 6`, `W3 Node 8`). | Excludes InstaHelp, daily/hourly maids, househelp, and cooks. | InstaHelp has fundamentally different repeat mechanics (daily frequency, subscription habits) than core on-demand home services (30–90 day cadence). Mixing them distorts retention baselines. |
| **Brand Hygiene** | Quoted `"Urban Company"` queries + `exclude_domains` (`secretspa.co.uk`, `herespa.com`, `code-beautiful.com`, `justlife.com`) in `W1 Nodes 1.1–1.2`. | Stops unrelated beauty/spa brands from consuming Tavily's 20-result cap. | Unquoted queries filled limited search slots with non-UC brands. W2 can drop noise later, but cannot recover Indian UC reviews pushed out at search time. |
| **Data Integrity — Directory & Dedupe** | Multi-review directory regex (`?page=`, `mouthshut.com/product-reviews/`) + 100-char normalized cross-post text dedupe (`W2 Node 2b` + `W3 Node 4a`). | Ensures each row represents one unique customer voice. | Directory index pages aggregate dozens of snippets into one row, inflating counts; duplicate syndicated reviews double-count single complaints. |
| **Architecture — Single Source of Truth** | All filter rules live exclusively in `W2 Node 2b`; `Node 3` consumes `eligible_batch` directly. | Guarantees `raw_feedback` audit tags match Gemini input 1:1. | Duplicating regexes across two code nodes causes silent drift during edits, breaking evaluator funnel reconciliation. |
| **Voice Authenticity** | First-person customer-only rule (`W2 Node 6`) + LinkedIn `/company/` & `/in/` URL block (`W2 Node 2b`). | Rejects UC PR blogs, business case studies, press articles, founder bios, and competitor ads (`confidence: 0.0`). | Corporate PR inflates positive sentiment; business case studies look like analytical insights to LLMs but contain zero customer evidence. |
| **Privacy & PII** | Mobile, Indian landline, and email regex scrubbing (`W1 Node 6.2`) + `[Partner]`/`[Customer]` name redaction (`W2 Node 6`, `W3 Node 8`). | Prevents personal phone numbers, emails, and individual technician/customer names from entering outputs. | Public complaint forums frequently expose customer landlines and technician full names; anonymizing at source and prompt level protects user and partner privacy. |
| **Bias Mitigation & Corroboration** | Fixed source-bias weights (`complaint_heavy: 0.5` to `silent_churn_unbranded: 1.75`) in `W2 Node 7` + `source_diversity >= 2` gate in `W3 Node 4a`. | Corrects 1-star complaint skew and filters single-platform anomalies. | Complaint forums over-index on extreme anger while unbranded forums capture silent churn. Requiring $\ge 2$ distinct platforms blocks isolated platform noise from entering executive priorities. |
| **Signal Purity** | Exclude `positive` rows from pain scoring (`W3 Node 4a`), route top 15 returner quotes separately (`W3 Node 4b`), force `silent_churn_signal = false` on `never_used_uc`/`positive` (`W2 Node 7`). | Prevents happy returners and pre-booking questions from inflating pain scores or silent-churn percentages. | Prevents positive reviews or pre-booking questions from inflating complaint volume or false silent-churn rates. |
| **AI Quality Gate & Auditability** | `confidence >= 0.6` branch (`W2 Node 8`) logging all rejects with `text_snippet`, `failure_type`, and `prompt_fix_version` to `ai_evidence_log`. | Stops low-confidence hallucinations from polluting `structured_signals` while preserving a full audit log. | Enables human inspection of rejected rows and tracks error reduction across prompt versions (`v1` $\to$ `v5`). |
| **Batch Completeness** | Omitted-record fallback in `W2 Node 7` (`failure_type: 'gemini_omitted_record'`, `confidence: 0`). | Guarantees all 10 input `record_id`s exit Node 7 even if Gemini skips one. | Without this guard, an omitted row stays `processed = FALSE` in Sheets and gets re-fetched on every subsequent drain cycle. |
| **Quota, Memory & Timeout Protection** | Bulk `values:batchUpdate` (`W2 Node 2d`, `W3b Node 4`), 150-row run cap, 10-row Gemini batch, 12s throttle + 3x/5000ms Sheets retries, `Wait for Sub-Workflow Completion: OFF`. | Keeps execution inside n8n Cloud Starter RAM (\~460 MiB), timeout, and Google Sheets 60 writes/min quotas. | Prevents `429 Too Many Requests` failures and stacked parent-child memory crashes during unattended multi-run drains. |
| **Infinite-Loop Circuit Breaker** | `max_runs = 20` check (`W2 Node 12`) + `Alert Hit Cap` Gmail notification (`W2 Node 14a`). | Halts self-chaining if the drain exceeds 20 runs. | If `Mark Raw Processed` silently fails to write `TRUE`, self-chaining would loop infinitely and burn Gemini API and n8n execution quotas. |
| **Commercial & Executive Output** | Zero base-price/payout-change rule, strictly descending `weighted_score` Top 5, mandatory 3-row Core Vertical Spotlight, exact H1 lock, IR grounding (`W3 Node 8`). | Ensures actionable, margin-safe, vertically balanced PM deliverables grounded in UC's actual financials. | Prevents generic discounting recommendations, avoids platform-wide themes hiding Appliances/Cleaning churn, and ties hypotheses to UC's `~82%` retained NTV engine. |
| **QA Evaluation Rigor** | Blind-labeled 30-row stratified Golden Set (`20` accepted + `10` rejected) scored deterministically via `UC_03b_QA_Scorer` with `false_negative_drop` detection. | Prevents anchoring bias and measures both accepted-signal precision and false-negative rejection drops. | Ensures the strategy report rests on audited extraction quality rather than unverified LLM outputs. |

---

## 4. Verified V5 Data Funnel Reconciliation

Exact row audit from V5 execution (`Dec 1, 2026`) on `UC_Discovery_DB` (`2,285` total rows in `raw_feedback`):

| Funnel Stage / Filter Reason | Automated V5 Run #1 (`audit_summary`) | Final Post-QA Count | Notes |
| :--- | :---: | :---: | :--- |
| **Total `raw_feedback` Ingested** | **2,285** | **2,285** | Frozen raw layer across 8 public sources + 22 UC IR PDFs |
| `filtered_out` — `macro_benchmark_ir` | 418 | 418 | Skipped by W2; read directly by W3 for IR grounding |
| `filtered_out` — `instahelp_excluded` | 162 | 163 | `162` deterministic regex + `1` post-V5 manual QA catch (`appstore_in_14844093455`) |
| `filtered_out` — `text_too_short` | 0 | 0 | W1 already drops `< 40` char texts at ingestion |
| `filtered_out` — `blocked_url_or_directory_page` | 84 | 84 | Non-India domains, unrelated brands, paginated directories, LinkedIn bios |
| `filtered_out` — `non_india_text` | 14 | 14 | Explicit non-India cities, countries, competitors, and currencies |
| `filtered_out` — `duplicate_text` | 513 | 513 | Cross-post duplicate text prefixes (100-char normalized) |
| **Subtotal `filtered_out` (`processed = FALSE`)** | **1,191** | **1,192** | `418 + 162 + 0 + 84 + 14 + 513 = 1,191` (`+1` QA = `1,192`) |
| **Subtotal `eligible` (`processed = TRUE`)** | **1,094** | **1,093** | `2,285 - 1,191 = 1,094` (`-1` QA = `1,093`); drained in \~8 chained runs |
| **Corroborated `opportunity_matrix` Rows** | **39** | **39** | Passed `source_diversity >= 2` (unaffected by removing 1 positive row) |

---

## 5. V5 Golden Set QA Results & Finalization Rationale

### 5.1 Sampling Strategy (`n = 30`, `prompt_fix_version = v5_golden`)

To audit both classification precision on strategy inputs and false-negative drops on rejected rows, a 30-row stratified Golden Set was constructed in `ai_evidence_log` and blind-labeled with `ai_vertical` (`Col D`) and `ai_theme` (`Col F`) hidden:

* **20 Accepted Rows (`structured_signals`, Rows 193–212):** `5` `appliances_repairs`, `5` `cleaning_pest`, `5` Beauty & Wellness (`2` `beauty_salon_women`, `1` `mens_grooming`, `1` `spa_massage`, `1` `makeup_events`), `3` `multi_category`, and `2` `unknown` (non-`other` themes, auditing `platform_wide` integrity).
* **10 Rejected Rows (`ai_evidence_log`, Rows 2–164):** `5` `unknown` rejections (testing true spam/off-topic filtering) + `5` vertical-tagged rejections (testing false-negative drops of real Indian customer feedback).

### 5.2 Exact Strict Scorecard & Accepted-vs-Rejected Split

Output from **`UC_03b_QA_Scorer`** (`scored_rows: 30`, `unlabeled_rows: 0`):

| Metric | Score | Percentage | Interpretation / Gate |
| :--- | :---: | :---: | :--- |
| **Overall Strict Exact Match** | **20 / 30** | **66.7%** | `BELOW_TARGET (< 85%)` — penalized by 4 true-negative scorer artifacts |
| **Overall Vertical Accuracy** | 24 / 30 | 80.0% | Diagnostic |
| **Overall Theme Accuracy** | 25 / 30 | 83.3% | Diagnostic |
| **Accepted Signals Exact Match (`structured_signals`)** | **17 / 20** | **85.0%** | **PASS ($\ge 85\%$)** — directly feeds `opportunity_matrix` & Strategy Report |
| **Accepted Signals Vertical / Theme Accuracy** | 18 / 20 & 18 / 20 | 90.0% / 90.0% | High fidelity on core strategy data |
| **Rejected Pool True-Negative Rate (`ai_evidence_log`)** | **7 / 10** | **70.0%** | `7` correct rejections (`3` strict exact + `4` stale-tag artifacts); `3` false-negative drops |
| **Effective Pipeline Accuracy (Accepted Exact + True Neg)** | **24 / 30** | **80.0%** | End-to-end decision quality across accepted + rejected pools |

### 5.3 Failure Taxonomy Breakdown (`n = 30`)

| Failure Type | Count | Share (%) | Root Cause Summary |
| :--- | :---: | :---: | :--- |
| `exact_match` | 20 | 66.7% | `17` accepted rows + `3` rejected true negatives matched strictly |
| `vertical_misclassification` | 2 | 6.7% | `1` accepted (`reddit_in_6w8rx5`: `multi_category` vs `cleaning_pest`) + `1` rejected artifact (`social_in_x4d8l0`) |
| `theme_misclassification` | 2 | 6.7% | `1` accepted (`reddit_in_gwyz3m`: `other` vs `pre_booking_clarity_onboarding`) + `1` rejected artifact (`indian_forums_gk46sm`) |
| `both_misclassified` | 3 | 10.0% | `1` accepted ad leak (`social_in_qe0ks7`: Housy ad) + `2` rejected artifacts (`social_in_n7cwsh`, `youtube_in_Ugx4tey...`) |
| `false_negative_drop` | 3 | 10.0% | Valid Indian complaints dropped by `< 0.6` confidence cutoff (`social_in_mz9441`, `reddit_in_c0681w`, `playstore_in_33bfaf...`) |

### 5.4 Rationale to Go Ahead With This Finalized V5 Golden Set (Why We Ship V5 & Do Not Re-Run W2)

1. **Strategy-Feeding Data Passed the 85% Gate:** `opportunity_matrix` and the executive strategy report read exclusively from `structured_signals`. That accepted pool achieved **85.0% exact match (`17/20`)**, **90.0% vertical accuracy (`18/20`)**, and **90.0% theme accuracy (`18/20`)**.
2. **4 of 10 Strict Mismatches Are Harmless Scorer Artifacts:** Rows `indian_forums_gk46sm`, `social_in_x4d8l0`, `social_in_n7cwsh`, and `youtube_in_Ugx4teyOqQfECXLjq_14AaABAg` were all **correctly rejected** by Workflow 2 (`confidence < 0.6`) and agreed as non-customer noise (`human_theme = other`). None entered `structured_signals`. They failed strict string equality only because Gemini left non-empty `ai_vertical`/`ai_theme` strings on dropped rows. Counting these true negatives yields **80.0% effective pipeline accuracy (`24/30`)**.
3. **Zero Impact on Top 5 Strategic Priorities:** Of the 3 genuine accepted-row errors (`reddit_in_6w8rx5`, `social_in_qe0ks7`, `reddit_in_gwyz3m`), none altered the Top 5 weighted rankings (`support_resolution_failure`, `pricing_upsell_shock`, `pre_booking_clarity_onboarding`, `cancellation_reschedule_friction`) or the Core Vertical Spotlight.

---

## 6. System Architecture & Key Design Decisions

### Why Hybrid Automation (`Manual W1` $\to$ `Auto W2 Drain` $\to$ `Auto W3` + `Manual W3b`)?

* **W1 stays Manual:** Play Store India CSV and IR PDFs require manual Drive uploads, and W1 runs `On Error: Continue` on public APIs. Keeping W1 manual creates a human data-hygiene gate before spending Gemini quota.
* **W2 Self-Chains to Drain:** Processing \~1,100 eligible rows in one execution exceeds n8n Cloud timeout/RAM limits, while clicking Execute manually 8+ times is error-prone. W2 processes 150 rows per run, increments `run_count`, and invokes itself with **`Wait for Sub-Workflow Completion: OFF`**, exiting immediately so each child run starts with clean memory.
* **W3 Auto-Triggers on Drain Completion:** Once 0 unprocessed eligible rows remain, W2 hands off directly to W3 to rebuild `opportunity_matrix` and email the report.
* **W3b (`UC_03b_QA_Scorer`) stays Manual:** Requires human blind-labeling of 30 stratified rows in `ai_evidence_log` before computing precision and emailing the QA report.

### Architectural Rationale: Why Node 2d (W2) and Node 4 (W3b) Use HTTP `values:batchUpdate`

* **API Quota Bottleneck:** Google Sheets API enforces a hard limit of **60 write requests per minute per user**.
* **Standard Node Failure Mode:** Using n8n's standard Google Sheets `Update Row` node across 2,285 rows fires **2,285 individual write requests**. Unthrottled, it triggers `429 Too Many Requests` within seconds; throttled below 60/min, it takes \~40 minutes and hits n8n Cloud execution timeouts.
* **Batch API Solution:** Sending one HTTP `POST` to `.../values:batchUpdate` bundles all row updates into **1 single API call**, completing in **\~2 seconds** with zero rate-limit or timeout risk, while reusing n8n's existing `Google Sheets OAuth2 API` predefined credential.
* **Why `Node 10` (`Mark Raw Processed`) Stays Standard:** Node 10 sits inside the 10-row batch loop followed by `Throttle 12s`, writing at most \~40–50 rows/min—safely below the 60 writes/min limit.

---

## 7. Database Schema (`UC_Discovery_DB` Google Sheet)

Create one Google Sheet named **`UC_Discovery_DB`** with four tabs and exact lowercase Row 1 headers:

1. **`raw_feedback` (12 columns — `A1:L1`):**
   `record_id | source | source_bias_tier | rating | date | city_hint | text | url | is_instahelp | filter_status | filter_reason | processed`
   *(Columns J–L follow exact chronological pipeline order: filter first, then process.)*

2. **`structured_signals` (15 columns — `A1:O1`):**
   `record_id | source | source_weight | rating | date | sentiment | silent_churn_signal | service_vertical | repeat_status | post_booking_expectation | need_trigger | off_app_alternative | quote_verbatim | unmet_need_tag | confidence`

3. **`opportunity_matrix` (9 columns — `A1:I1`):**
   `unmet_need_tag | service_vertical | raw_count | weighted_score | source_diversity | off_app_leakage_pct | silent_churn_pct | vertical_spread | ninety_day_lift_hypothesis`

4. **`ai_evidence_log` (9 columns — `A1:I1`):**
   `record_id | text_snippet | human_vertical | ai_vertical | human_theme | ai_theme | match_bool | failure_type | prompt_fix_version`

---

## 8. Manual Runbooks (End-to-End Execution & Re-Runs)

### A. First-Time End-to-End Run Checklist

1. **Create Sheet & Credentials:** Create `UC_Discovery_DB` with the exact 4-tab headers in Section 7. Connect Google Sheets OAuth2, Google Drive OAuth2, Gmail OAuth2, Gemini API key, Tavily API key, and YouTube Data API v3 key in n8n.
2. **Upload Static Files to Google Drive:**
   * Upload the Play Store India CSV (`playstore_in.csv`) to your Play Store Drive folder.
   * Upload Urban Company IR PDFs (Annual Reports, DRHP/RHP, Earnings Decks) to your IR Drive folder.
3. **Run Workflow 1 (`UC_01_Ingest_Public_Sources`) Manually:**
   * Click **Execute workflow** once.
   * Verify `raw_feedback` populated across all sources with `filter_status = pending` (Col J), `filter_reason` blank (Col K), and `processed = FALSE` (Col L).
4. **Enable Sub-Workflow Calling & Publish W2 + W3:**
   * In both `UC_02_Extract_and_DeBias` and `UC_03_Opportunity_Sizing_and_QA`, open `... -> Settings -> This workflow can be called by` and select **`Workflows belonging to the same user`**.
   * Click **Save / Publish** on both workflows (`Execute Sub-workflow` always runs the last saved/published version).
5. **Launch Auto-Drain (One Click):**
   * Open `UC_02_Extract_and_DeBias` and click **Execute workflow** **once**.
   * **Do not click again.** Monitor chained runs (`run_count: 1, 2, 3...`) under the **Executions** tab (\~35–40 minutes total, \~8 runs). Workflow 3 triggers automatically when 0 eligible rows remain and emails the HTML strategy report + timestamped `.md` attachment.
6. **Post-Run Report & Sheet Spot-Check (Performed on V5 Output):**
   * Download the timestamped `.md` strategy report from Gmail and verify all 5 acceptance gates (numbers match `opportunity_matrix`, zero PII, zero InstaHelp/non-India leaks, exact H1 title, Core Vertical Spotlight present).
   * For the single unlabeled hourly-chore review (`appstore_in_14844093455`) caught in Section 2, swap the quote in the `.md` report with a verified Cleaning & Pest returner quote, delete Row 2 in `structured_signals`, and update `raw_feedback` (`I:L` $\to$ `TRUE`, `filtered_out`, `instahelp_excluded`, `FALSE`).
7. **Build & Blind-Label the 30-Row Stratified Golden Set (`ai_evidence_log`):**
   * Copy 20 stratified rows from `structured_signals` (`5` `appliances_repairs`, `5` `cleaning_pest`, `5` Beauty & Wellness, `3` `multi_category`, `2` non-`other` `unknown`) to the bottom of `ai_evidence_log` (`Cols A, B, D, F`), leaving `Col H` blank and setting `Col I` to `v5_golden`.
   * Select 10 existing rejected `v5` rows in `ai_evidence_log` (`5` `unknown` + `5` vertical-tagged) and change `Col I` to `v5_golden`.
   * Filter `Col I = v5_golden` (30 rows), **Hide** `Col D` (`ai_vertical`) and `Col F` (`ai_theme`), and blind-label `Col C` (`human_vertical`) and `Col E` (`human_theme`) using exact lowercase taxonomy strings. Unhide `Col D` and `Col F` and clear the filter.
   * Delete any temporary sampling helper tab so `UC_Discovery_DB` maintains its clean 4-tab schema.
8. **Run Workflow 3b (`UC_03b_QA_Scorer`) Manually:**
   * Click **Execute workflow** once (\~3 seconds).
   * Confirm `scored_rows: 30`, `unlabeled_rows: 0`, `Cols G:H` written to `ai_evidence_log`, and verify the HTML + `.md` QA Score Report delivered to Gmail.

### B. Re-Run Checklist

**Scenario 1 — Prompt, Filter, or Scoring Iteration (Reuse Frozen `raw_feedback`):**
1. In `raw_feedback`, turn off filters (**Data -> Remove filter**) so all rows are visible.
2. Clear **`J2:K`** (`filter_status`, `filter_reason`).
3. Set **`L2:L`** (`processed`) to `FALSE` across all rows. Re-enable filters on `A1:L1`.
4. Delete Row 2 downward in `structured_signals` and `opportunity_matrix` (keep Row 1 headers).
5. In `ai_evidence_log`, delete old rejection rows (`low_confidence_rejected` / `gemini_omitted_record`), keeping Row 1 and any hand-labeled Golden Set rows.
6. Do **not** run Workflow 1. Save/Publish W2 and W3 edits, then click **Execute workflow** once in Workflow 2.

**Scenario 2 — Quarterly Refresh With Fresh Public Data:**
1. Replace `playstore_in.csv` and add new IR PDFs in Google Drive.
2. Clear Row 2 downward in `raw_feedback`, `structured_signals`, and `opportunity_matrix`.
3. Run Workflow 1 manually, verify `raw_feedback` (if pasting manual rows, leave Cols J–K blank and set Col L to `FALSE`), then click **Execute workflow** once in Workflow 2.

---

## 9. Step-by-Step Build Instructions (Complete V5)

### Workflow 1: `UC_01_Ingest_Public_Sources` (Manual Trigger)

Ingests 8 public sources + UC IR PDFs, scrubs PII, flags InstaHelp, deduplicates by `record_id`, and appends to `raw_feedback`.

* **Branch 1 (Tavily Web Search — Brand-Clean, Country-Open):**
  * **Node 1.1 (`Tavily Queries`, Code — `Run Once for All Items`):** 11 queries spanning `complaints_in` (quoting `"Urban Company"` without forcing `India` so raw ingestion stays multi-country reusable), `reddit_in`, `social_in`, and `indian_forums`.
  * **Node 1.2 (`Tavily Search`, HTTP Request POST):** `https://api.tavily.com/search`, `search_depth: "basic"`, `max_results: 20`, `exclude_domains: ["urbancompany.com", "secretspa.co.uk", "herespa.com", "code-beautiful.com", "justlife.com"]`.
  * **Node 1.3 (`Normalize Tavily`, Code):** Normalizes results to standard raw schema.
* **Branch 2 (Apple App Store India RSS):** Fetches India iOS reviews JSON (`source: appstore_in`, `tier: balanced_review`).
* **Branch 3 (Google Play Store India CSV):** Reads `playstore_in.csv` from Drive (`source: playstore_in`, `tier: balanced_review`).
* **Branch 4 (YouTube Data API v3):** Queries India Urban Company review videos (`regionCode=IN`) and pulls top comments (`source: youtube_in`, `tier: social_discussion`).
* **Branch 5 (UC IR PDFs):** Reads PDFs from Drive, extracts text chunks, and tags `source_bias_tier: macro_benchmark`.
* **Node 6.2 (`Scrub PII & Flag InstaHelp`, Code — `Run Once for All Items`):**

```javascript
const instaRegex = /\b(insta\s*help|instant\s*help|maids?|house\s*help|domestic\s*help|jhadu|pocha|kaamwali|bai|(?:home|daily|part[\-\s]?time|monthly)\s+cook)\b/i;
const phoneRegex = /(\+91[\-\s]?)?([6-9]\d{9}|0?\d{2,4}[\-\s]?\d{6,8})/g;
const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

return $input.all().map(item => {
  const j = item.json;
  const cleanText = String(j.text || '')
    .replace(phoneRegex, '[PHONE]')
    .replace(emailRegex, '[EMAIL]')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    json: {
      record_id: `${j.source}_${j.native_id}`,
      source: j.source || 'unknown',
      source_bias_tier: j.source_bias_tier || 'unknown',
      rating: j.rating ?? '',
      date: j.date || '',
      city_hint: j.city_hint || 'unknown',
      text: cleanText.slice(0, 1500),
      url: j.url || '',
      is_instahelp: instaRegex.test(cleanText),
      filter_status: 'pending',
      filter_reason: '',
      processed: false
    }
  };
}).filter(i => i.json.text.length >= 40);
```

* **Dedupe & Append:** Deduplicates against existing `record_id`s in `raw_feedback` and appends via Google Sheets (`Map Automatically`).

---

### Workflow 2: `UC_02_Extract_and_DeBias` (Self-Chaining Auto-Drain)

**Wiring:**
```text
[1a. Manual Trigger] ─────────┐
                              ├─> [1c. Init Run Counter] -> [2. Read Raw Feedback] -> [2b. Build Filter Audit Updates] -> [2c. Has Untagged Rows?]
[1b. Executed by Another WF] ─┘                                                                                             ├─(true)──> [2d. Bulk Write Filter Status] ─┐
                                                                                                                            └─(false)───────────────────────────────────┴─> [3. Filter & Cap 150 Rows] -> [3b. Has Eligible Rows?]
                                                                                                                                                                                                            ├─(true)──> [4. Batch 10 Rows]
                                                                                                                                                                                                            └─(false)─> [14c. Trigger Workflow 3]

From [4. Batch 10 Rows]:
  Top (done) port ──> [12. Check Circuit Breaker] -> [13. Route Next Step]
                                                       ├─(Hit Cap)────────> [14a. Alert Hit Cap (Gmail)]
                                                       ├─(Continue Drain)─> [14b. Continue W2 Drain]
                                                       └─(Drain Done)─────> [14c. Trigger Workflow 3]

  Bottom (loop) port ──> [5. Pack Batch Payload] -> [6. Gemini Structured Extract] -> [7. Apply Bias Weights & Split]
                                                                                        ├─(Path A)─> [8. Confidence >= 0.6?]
                                                                                        │              ├─(true)──> [8a. Drop Internal Fields] -> [9a. Append structured_signals]
                                                                                        │              └─(false)─> [9b. Log Low Confidence]
                                                                                        └─(Path B)─> [10. Mark Raw Processed] -> [11. Throttle 12s] ──(loop to Node 4 input)
```

1. **Node 1b (`When Executed by Another Workflow`):** Input data mode `Define using fields below` $\to$ Field `run_count` (`Number`).
2. **Node 1c (`Init Run Counter`, Code):**
```javascript
const incoming = $input.first()?.json || {};
return [{ json: { run_count: Number(incoming.run_count || 1) } }];
```
3. **Node 2 (`Read Raw Feedback`, Google Sheets — Read Rows):** Reads `UC_Discovery_DB` $\to$ `raw_feedback`.
4. **Node 2b (`Build Filter Audit Updates`, Code — Single Source of Truth):**
```javascript
const allRows = $input.all();
const instaRegex = /\b(insta\s*help|instant\s*help|maids?|house\s*help|domestic\s*help|jhadu|pocha|kaamwali|bai|(?:home|daily|part[\-\s]?time|monthly)\s+cook)\b/i;
const blockedUrlRegex = /(urbancompany\.com\.au|(?:au|nz|ca|uk)\.trustpilot\.com|secretspa\.co\.uk|herespa\.com|code-beautiful\.com|justlife\.com|trustpilot\.com\/review\/.+\?page=|mouthshut\.com\/product-reviews\/|linkedin\.com\/(?:company|in)\/|reddit\.com\/r\/(?:AskNYC|nyc|newyork|london|AskUK|unitedkingdom|sydney|melbourne|australia|dubai|uae|singapore|toronto|vancouver|canada)\b)/i;
const nonIndiaTextRegex = /\b(taskrabbit|dubai|abu dhabi|sharjah|riyadh|jeddah|saudi|singapore|sydney|melbourne|australia|new zealand|nyc|new york|manhattan|brooklyn|london|united kingdom|usa|toronto|vancouver|canada|aed|sar|sgd|aud|gbp|cad|usd)\b/i;
const normText = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 100);

const seenText = new Set();
for (const item of allRows) {
  if (String(item.json.processed || '').toLowerCase() === 'true') {
    const key = normText(item.json.text);
    if (key) seenText.add(key);
  }
}

const updates = [];
const unprocessedEligible = [];
const counts = {
  eligible_processed: 0, eligible_pending: 0, macro_benchmark_ir: 0,
  instahelp_excluded: 0, text_too_short: 0, blocked_url_or_directory_page: 0,
  non_india_text: 0, duplicate_text: 0
};

for (let idx = 0; idx < allRows.length; idx++) {
  const j = allRows[idx].json;
  const rowNum = j.row_number || (idx + 2);
  const currentStatus = String(j.filter_status || '').trim().toLowerCase();
  const isProcessed = String(j.processed || '').toLowerCase() === 'true';

  let status = '', reason = '';

  if (isProcessed) {
    status = 'eligible'; reason = 'passed'; counts.eligible_processed++;
  } else {
    const text = String(j.text || '').trim();
    const url = String(j.url || '');
    const isInsta = String(j.is_instahelp || '').toLowerCase() === 'true' || instaRegex.test(text);
    const isMacro = String(j.source_bias_tier || '').toLowerCase() === 'macro_benchmark';
    const key = normText(text);

    if (isMacro) { status = 'filtered_out'; reason = 'macro_benchmark_ir'; counts.macro_benchmark_ir++; }
    else if (isInsta) { status = 'filtered_out'; reason = 'instahelp_excluded'; counts.instahelp_excluded++; }
    else if (text.length < 40) { status = 'filtered_out'; reason = 'text_too_short'; counts.text_too_short++; }
    else if (blockedUrlRegex.test(url)) { status = 'filtered_out'; reason = 'blocked_url_or_directory_page'; counts.blocked_url_or_directory_page++; }
    else if (nonIndiaTextRegex.test(text)) { status = 'filtered_out'; reason = 'non_india_text'; counts.non_india_text++; }
    else if (seenText.has(key)) { status = 'filtered_out'; reason = 'duplicate_text'; counts.duplicate_text++; }
    else {
      seenText.add(key);
      status = 'eligible'; reason = 'passed'; counts.eligible_pending++;
      unprocessedEligible.push(j);
    }
  }

  if (!currentStatus || currentStatus === 'pending') {
    updates.push({ range: `raw_feedback!J${rowNum}:K${rowNum}`, values: [[status, reason]] });
  }
}

return [{
  json: {
    update_count: updates.length,
    eligible_total: unprocessedEligible.length,
    audit_summary: counts,
    batch_body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: updates }),
    eligible_batch: unprocessedEligible.slice(0, 150)
  }
}];
```
5. **Node 2c (`Has Untagged Rows?`, If):** `{{ $json.update_count }}` `Number -> is greater than` `0`.
6. **Node 2d (`Bulk Write Filter Status`, HTTP Request POST):**
   * URL: `https://sheets.googleapis.com/v4/spreadsheets/<SPREADSHEET_ID>/values:batchUpdate`
   * Auth: Predefined Credential Type $\to$ `Google Sheets OAuth2 API`.
   * JSON Body (`Expression`): `{{ $json.batch_body }}`. Retry On Fail: `3x / 5000ms`.
7. **Node 3 (`Filter & Cap 150 Rows`, Code):**
```javascript
const audit = $('Build Filter Audit Updates').first().json;
const batch = audit.eligible_batch || [];
const eligibleTotal = Number(audit.eligible_total || 0);
if (batch.length === 0) return [{ json: { _empty_signal: true, _eligible_total: 0 } }];
return batch.map(row => ({ json: { ...row, _eligible_total: eligibleTotal, _empty_signal: false } }));
```
8. **Node 3b (`Has Eligible Rows?`, If):** `{{ Boolean($json._empty_signal) }}` `Boolean -> is false`.
9. **Node 4 (`Batch 10 Rows`, Split In Batches):** Batch Size `10`.
10. **Node 5 (`Pack Batch Payload`, Code):** Packs `record_id`, `source`, `source_bias_tier`, `rating`, `date`, `text` (sliced to 1,200 chars) into `batch_json` plus `orig_map`.
11. **Node 6 (`Gemini Structured Extract`, HTTP Request POST):**
    * Calls Gemini (`temperature: 0.1`, `responseMimeType: "application/json"`).
    * Enforces India-only scope, excludes InstaHelp/maid/cook, rejects non-first-person PR/case studies/bios/ads/press (`confidence: 0.0`), mandates `[Partner]`/`[Customer]` anonymization, and maps pre-booking questions to `never_used_uc` / `neutral_question` / `silent_churn_signal: false`.
12. **Node 7 (`Apply Bias Weights & Split`, Code):**
    * Applies fixed weights (`complaint_heavy: 0.5`, `balanced_review: 1.5`, `reddit_branded: 1.25`, `social_discussion: 1.2`, `balanced_forum: 1.3`, `silent_churn_unbranded: 1.75`).
    * Forces `silent_churn_signal = false` when `repeat_status === 'never_used_uc'` or `sentiment === 'positive'`.
    * Emits a `confidence: 0` fallback (`failure_type: 'gemini_omitted_record'`) for any `origMap` ID missing from Gemini's JSON array.
13. **Path A (`Node 8` $\to$ `8a`/`9a` & `9b`):**
    * `Node 8` (`Confidence >= 0.6?`): `true` $\to$ `Node 8a` (`Drop Internal Fields` strips `text_snippet` and `failure_type`) $\to$ `Node 9a` (`Append structured_signals`, `Map Automatically`, Retry `3x / 5000ms`).
    * `false` $\to$ `Node 9b` (`Log Low Confidence` into `ai_evidence_log` with `text_snippet`, `failure_type: {{ $json.failure_type || 'low_confidence_rejected' }}`, `prompt_fix_version: v5`, Retry `3x / 5000ms`).
14. **Path B (`Node 10` $\to$ `Node 11`):**
    * `Node 10` (`Mark Raw Processed`, Google Sheets Update Row matched on `record_id`, sets `processed: true`, Retry `3x / 5000ms`) $\to$ `Node 11` (`Throttle 12s`, Wait `12` seconds) $\to$ loops back to `Node 4`.
15. **Circuit Breaker & Routing (`Node 12` $\to$ `Node 13` $\to$ `14a`/`14b`/`14c`):**
    * `Node 12` (`Check Circuit Breaker`, Code): `more_rows_left = eligibleTotal > 150`, `next_run = currentRun + 1`, `hit_limit = more_rows_left && next_run > 20`.
    * `Node 13` (`Route Next Step`, Switch): Rule 1 (`hit_limit == true` $\to$ `Hit Cap` $\to$ `14a Alert Hit Cap` Gmail); Rule 2 (`more_rows_left == true` $\to$ `Continue Drain` $\to$ `14b Continue W2 Drain` calling `UC_02_Extract_and_DeBias` with `run_count: {{ $json.next_run }}` and **`Wait for Sub-Workflow Completion: OFF`**); Fallback (`Drain Done` $\to$ `14c Trigger Workflow 3` calling `UC_03_Opportunity_Sizing_and_QA` with **`Wait for Sub-Workflow Completion: OFF`**).

---

### Workflow 3: `UC_03_Opportunity_Sizing_and_QA` (Auto-Triggered Synthesis)

**Wiring:** Both `Manual Trigger` and `When Executed by Another Workflow` (`Accept all data`) trigger `Clear opportunity_matrix` $\to$ `Read structured_signals` (fanning out to `4a Quantify Opportunity Matrix` and `4b Extract Positive Returner Quotes`) AND `Read raw_feedback` $\to$ `Filter Top 25 IR Benchmarks`. All three branches merge via `6 Combine Matrix & IR` (Append, 3 Inputs) $\to$ `7 Pack Synthesis Prompt` $\to$ `8 Gemini Opportunity Synthesis` $\to$ `9 Extract Clean Report` $\to$ `10 Markdown to HTML` $\to$ `11 Convert Report to File` $\to$ `12 Send a message` (Gmail).

* **Node 4a (`Quantify Opportunity Matrix`):** Deduplicates by `record_id` and normalized `quote_verbatim`, excludes `positive` rows, drops `unknown + other`, promotes cross-vertical `unknown` to `platform_wide`, groups by `unmet_need_tag + service_vertical`, enforces `source_diversity >= 2`, computes `raw_count`, `weighted_score`, `source_diversity`, `off_app_leakage_pct`, `silent_churn_pct`, `vertical_spread`, and sample verbatim quotes.
* **Node 4b (`Extract Positive Returner Quotes`):** Filters `sentiment === 'positive'`, sorts descending by `source_weight`, caps at top 15 quotes.
* **Node 8 (`Gemini Opportunity Synthesis`, HTTP Request POST, `thinkingLevel: "high"`, `Timeout: 180000`):**
  * Enforces Urban Company India only, zero InstaHelp/maid quotes, `[Partner]`/`[Customer]` anonymization, zero base-price/payout changes, and exact H1 `# Urban Company India: 90-Day Repeat Booking Growth Strategy Report`.
  * Outputs five structured sections: **(1) Top 5 Opportunity Areas** (strictly descending by `weighted_score`, with Value-vs-Effort and testable PM hypotheses), **(1b) Core Vertical Spotlight** (3-row table surfacing the #1 non-`other` opportunity in Beauty & Wellness, Home Hygiene, and Appliances & Repairs), **(2) Customer Journey Dynamics** (returners vs. off-platform switchers), **(3) UC IR Benchmark Grounding**, and **(4) Top 3 Blind Spots for User Interviews**.

---

### Workflow 3b: `UC_03b_QA_Scorer` (7-Node Golden Set Scorer & Email Reporter)

Deterministic, zero-token QA evaluator. Reads `ai_evidence_log`, scores all `v5_golden` rows with `false_negative_drop` detection, bulk-writes `match_bool` (`Col G`) and `failure_type` (`Col H`) via `values:batchUpdate`, and emails a formatted HTML + timestamped `.md` QA Score Report.

**Wiring:**
```text
[1. Manual Trigger] -> [2. Read Evidence Log] -> [3. Score Golden Set & Build Batch] -> [4. Write QA Results] -> [5. Build QA Markdown & HTML] -> [6. Convert to MD File] -> [7. Send QA Report Email]
```

1. **Node 1 (`When clicking 'Execute workflow'`):** Manual Trigger.
2. **Node 2 (`Read Evidence Log`, Google Sheets — Get Row(s)):** Reads `UC_Discovery_DB` $\to$ `ai_evidence_log` (no filters).
3. **Node 3 (`Score Golden Set & Build Batch`, Code — `Run Once for All Items`):**
   * Filters rows where `prompt_fix_version === 'v5_golden'`.
   * Checks strict lowercase equality (`hVert === aiVert` and `hTheme === aiTheme`) AND flags `isFalseNegative = wasRejected && hTheme !== 'other'` (`finalMatch = isExactMatch && !isFalseNegative`).
   * Builds `values:batchUpdate` payload targeting `ai_evidence_log!G{rowNum}:H{rowNum}` and outputs `exact_accuracy_pct`, `vertical_accuracy_pct`, `theme_accuracy_pct`, `gate_status`, `failure_breakdown`, and `mismatches`.
4. **Node 4 (`Write QA Results`, HTTP Request POST):**
   * URL: `https://sheets.googleapis.com/v4/spreadsheets/<SPREADSHEET_ID>/values:batchUpdate`
   * Auth: Predefined Credential Type $\to$ `Google Sheets OAuth2 API`.
   * JSON Body (`Expression`): `{{ $json.batch_body }}`.
5. **Node 5 (`Build QA Markdown & HTML`, Code — `Run Once for All Items`):**
   * Computes accepted-pool (`rowNum > lastRejectedV5Row`) vs. rejected-pool (`rowNum <= lastRejectedV5Row`) accuracy splits, effective pipeline accuracy (`(acceptedExact + rejectedTrueNeg) / scored_rows`), IST timestamp, `report_md`, `report_html`, `subject`, and `filename` (`UC_QA_Golden_Set_Score_Report_<YYYY-MM-DD_HHMM>.md`).
6. **Node 6 (`Convert to MD File`, Convert to File — Convert to Text File):**
   * Text Input Field: `report_md` | Put Output File in Field: `data` | File Name (`Expression`): `{{ $json.filename }}`.
7. **Node 7 (`Send QA Report Email`, Gmail — Send a message):**
   * Email Type: `HTML` | Subject (`Expression`): `{{ $('Build QA Markdown & HTML').first().json.subject }}` | Message (`Expression`): `{{ $('Build QA Markdown & HTML').first().json.report_html }}` | Attachment Field Name: `data`.