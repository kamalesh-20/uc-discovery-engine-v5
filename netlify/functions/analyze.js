const INSTA_REGEX = /\b(insta\s*help|instant\s*help|maids?|house\s*help|domestic\s*help|jhadu|pocha|kaamwali|bai|(?:home|daily|part[\-\s]?time|monthly)\s+cook)\b/i;
const BLOCKED_URL_REGEX = /(urbancompany\.com\.au|(?:au|nz|ca|uk)\.trustpilot\.com|secretspa\.co\.uk|herespa\.com|code-beautiful\.com|justlife\.com|trustpilot\.com\/review\/.+\?page=|mouthshut\.com\/product-reviews\/|linkedin\.com\/(?:company|in)\/|reddit\.com\/r\/(?:AskNYC|nyc|newyork|london|AskUK|unitedkingdom|sydney|melbourne|australia|dubai|uae|singapore|toronto|vancouver|canada)\b)/i;
const NON_INDIA_TEXT_REGEX = /\b(taskrabbit|dubai|abu dhabi|sharjah|riyadh|jeddah|saudi|singapore|sydney|melbourne|australia|new zealand|nyc|new york|manhattan|brooklyn|london|united kingdom|usa|toronto|vancouver|canada|aed|sar|sgd|aud|gbp|cad|usd)\b/i;
const PHONE_REGEX = /(\+91[\-\s]?)?([6-9]\d{9}|0?\d{2,4}[\-\s]?\d{6,8})/g;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

const WEIGHTS = {
  complaint_heavy: 0.5,
  balanced_review: 1.5,
  reddit_branded: 1.25,
  social_discussion: 1.2,
  balanced_forum: 1.3,
  silent_churn_unbranded: 1.75
};

const SYSTEM_PROMPT = `You are a product discovery analyst for Urban Company India ONLY (strictly exclude InstaHelp, maid/househelp/domestic-help/cook services, and all non-India countries: UAE, Saudi Arabia, Singapore, Australia, US, UK, NZ, Canada). Return a single JSON object using ONLY evidence present in the text. Use 'unknown' or 'not_mentioned' if absent. Never guess demographics.

First-person customer voice, spam & scope rule: Set confidence to 0.0 if the text is NOT genuine first-person customer feedback or a real customer question about Urban Company India or Indian home-service alternatives. Specifically set confidence to 0.0 for: corporate PR/company blogs, business/marketing case studies, LinkedIn bios, news/press articles, competitor ads/vendor pitches, SEO listicles, InstaHelp/maid/domestic-help/cook services, or non-India markets.

PII & Anonymization rule: NEVER include any personal name of a partner, technician, or customer in quote_verbatim or any field. Replace personal names with [Partner] or [Customer].

Pre-booking rule: If the user has not booked yet and is asking what is included or how a service works, set repeat_status to 'never_used_uc', sentiment to 'neutral_question', and silent_churn_signal to false.

Allowed sentiment: ['positive', 'negative', 'neutral_question']
Allowed service_vertical: ['beauty_salon_women', 'mens_grooming', 'makeup_events', 'spa_massage', 'cleaning_pest', 'appliances_repairs', 'multi_category', 'unknown']
Allowed repeat_status: ['returned', 'one_and_done_churned', 'switched_off_platform', 'never_used_uc', 'unclear']
Allowed off_app_alternative: ['local_vendor_parlor', 'direct_uc_partner_poaching', 'society_whatsapp_group', 'neighbour_family_referral', 'diy', 'competitor_app', 'none_mentioned']
Allowed unmet_need_tag: ['partner_consistency_rebooking', 'forgotten_maintenance_trigger', 'post_service_warranty_followup', 'pricing_upsell_shock', 'slot_availability_peak', 'quality_hygiene_gap', 'cross_category_unawareness', 'off_platform_disintermediation', 'cancellation_reschedule_friction', 'pre_booking_clarity_onboarding', 'support_resolution_failure', 'other']

Return JSON keys: sentiment, service_vertical, repeat_status, post_booking_expectation, need_trigger, off_app_alternative, quote_verbatim (max 25 words, anonymized), unmet_need_tag, silent_churn_signal (boolean), confidence (0.0 to 1.0).`;

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const rawText = String(body.text || '').trim();
    const url = String(body.url || '').trim();
    const source = String(body.source || 'reddit_in');
    const tier = String(body.source_bias_tier || 'reddit_branded');

    const scrubbedText = rawText
      .replace(PHONE_REGEX, '[PHONE]')
      .replace(EMAIL_REGEX, '[EMAIL]')
      .replace(/\s+/g, ' ')
      .trim();

    let filterStatus = 'eligible';
    let filterReason = 'passed';

    if (scrubbedText.length < 40) {
      filterStatus = 'filtered_out';
      filterReason = 'text_too_short';
    } else if (INSTA_REGEX.test(scrubbedText)) {
      filterStatus = 'filtered_out';
      filterReason = 'instahelp_excluded';
    } else if (url && BLOCKED_URL_REGEX.test(url)) {
      filterStatus = 'filtered_out';
      filterReason = 'blocked_url_or_directory_page';
    } else if (NON_INDIA_TEXT_REGEX.test(scrubbedText)) {
      filterStatus = 'filtered_out';
      filterReason = 'non_india_text';
    }

    if (filterStatus === 'filtered_out') {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage_reached: 'W2_Node_2b_Deterministic_Filter',
          filter_status: filterStatus,
          filter_reason: filterReason,
          pii_scrubbed_text: scrubbedText,
          routed_to: 'Excluded before Gemini (0 tokens used)'
        })
      };
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Missing GEMINI_API_KEY env var in Netlify.' }) };
    }

    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const gemRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{
          parts: [{
            text: JSON.stringify({
              record_id: 'live_test_001',
              source,
              source_bias_tier: tier,
              text: scrubbedText.slice(0, 1200)
            })
          }]
        }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
      })
    });

    const gemJson = await gemRes.json();
    if (!gemRes.ok || gemJson.error) {
      return {
        statusCode: 502,
        body: JSON.stringify({ error: 'Gemini API call failed', details: gemJson.error || gemJson })
      };
    }

    const parts = gemJson.candidates?.[0]?.content?.parts || [];
    const textPart = parts.find(p => p.text && !p.thought) || parts[parts.length - 1];
    const cleanJsonText = String(textPart?.text || '')
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanJsonText);
    const row = Array.isArray(parsed) ? parsed[0] : parsed;

    const sentiment = String(row.sentiment || 'negative').toLowerCase();
    const repeatStatus = String(row.repeat_status || 'unclear').toLowerCase();
    const confidence = Number(row.confidence || 0);
    const isSilentChurn = (repeatStatus === 'never_used_uc' || sentiment === 'positive')
      ? false
      : Boolean(row.silent_churn_signal || tier === 'silent_churn_unbranded');

    const passedGate = confidence >= 0.6;

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage_reached: 'W2_Node_8_Confidence_Gate',
        filter_status: 'eligible',
        filter_reason: 'passed',
        pii_scrubbed_text: scrubbedText,
        source_weight: WEIGHTS[tier] ?? 1.0,
        routed_to: passedGate ? 'structured_signals (Accepted — feeds opportunity_matrix)' : 'ai_evidence_log (Rejected — confidence < 0.6)',
        extracted_signal: {
          sentiment,
          silent_churn_signal: isSilentChurn,
          service_vertical: row.service_vertical || 'unknown',
          repeat_status: repeatStatus,
          post_booking_expectation: row.post_booking_expectation || 'not_mentioned',
          need_trigger: row.need_trigger || 'not_mentioned',
          off_app_alternative: row.off_app_alternative || 'none_mentioned',
          quote_verbatim: String(row.quote_verbatim || '').slice(0, 220),
          unmet_need_tag: row.unmet_need_tag || 'other',
          confidence
        }
      })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};