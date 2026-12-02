# Urban Company India: 90-Day Repeat Booking AI Discovery Engine (v5.0)

Public repository hosting the 4 production n8n workflow blueprints (`workflows/`), the v5.0 Master Guide (`docs/`), and a serverless read-only live tester (`public/` + `netlify/functions/analyze.js`) that mirrors `UC_02_Extract_and_DeBias` guardrails and extraction logic.

## Live Tester
- Hosted on Netlify: `https://uc-discovery-engine-v5.netlify.app`

## Workflows Included
1. `workflows/UC_01_Ingest_Public_Sources.json` — Ingests 8 public India sources + 22 IR PDFs, scrubs PII, flags InstaHelp.
2. `workflows/UC_02_Extract_and_DeBias.json` — Single-source deterministic filter audit (`values:batchUpdate`), batched Gemini extraction, fixed source-bias weights, self-chaining auto-drain with circuit breaker.
3. `workflows/UC_03_Opportunity_Sizing_and_QA.json` — Cross-platform corroboration (`source_diversity >= 2`), weighted opportunity sizing, IR grounding, HTML + `.md` report delivery.
4. `workflows/UC_03b_QA_Scorer.json` — Deterministic 30-row Golden Set scorer with `false_negative_drop` detection and automated QA report email.