# Unit Economics — TokenTrim & Meterline Funnel

## 1. Cost to Operate TokenTrim (Per 1,000 Audits / Month)

TokenTrim is architected to keep marginal cost near zero by running all cost math locally in TypeScript and using AI strictly for optional intake parsing.

| Cost Component | Usage Assumption (per 1,000 Audits) | Unit Cost | Monthly Cost |
| :--- | :--- | :--- | :--- |
| **Gemini Intake API (`/api/intake`)** | ~60% of users use AI intake (600 calls × ~900 in / 350 out tokens) | ~$0.0005 / call | **$0.30** |
| **Vercel Hosting (Hobby → Pro)** | Static + lightweight serverless API routes & OG generation | $0 (Hobby) / $20 (Pro) | **$0 – $20.00** |
| **Supabase Postgres** | 1,000 JSONB report rows + ~150 lead rows (~5 MB total) | Free tier (500 MB) | **$0.00** |
| **Resend Transactional Email** | ~150 report emails/month | Free tier (3,000/mo) | **$0.00** |
| **Total Operating Cost (1,000 Audits)** | **Variable cost per audit: ~$0.0003** | — | **$0.30 – $20.30/mo** |

*Hard cost guardrail:* `DAILY_LLM_BUDGET_USD=5` and per-IP rate limiting cap worst-case abuse spend at **$150/month** even under a sustained bot attack.

---

## 2. Funnel Conversion & Customer Acquisition Cost (CAC)

Assuming **1,000 monthly audits** (blended organic + community distribution, $500/mo content/founder-time allocation):

| Funnel Stage | Conversion Rate | Volume / Month |
| :--- | :---: | :---: |
| Completed Audits | 100% | 1,000 |
| Qualified High-Savings Audits (`≥ $1,000/mo` savings) | 25% | 250 |
| Lead Submissions (`meterline_call` + `report_save`) | 15% of qualified | ~38 leads |
| Discovery Calls Booked | 35% of high-intent leads | ~13 calls |
| Closed-Won Meterline Customers | 20% of calls | **2.5 – 3 customers/mo** |

- **Blended Tool + Content CAC:** ~$520 / 2.5 customers = **~$208 per customer** (excluding sales-rep salary; ~$800–$1,200 fully loaded with AE time).

---

## 3. Meterline Revenue, Gross Margin & LTV

Assume a median converted startup spends **$10,000/mo** on LLMs before optimization, optimizes down to **$4,000/mo** list-equivalent spend through TokenTrim's recommendations, and routes through Meterline:

- **Customer Committed Spend via Meterline:** $4,000 × (1 − 20% customer discount) = **$3,200/mo**
- **Meterline Wholesale Margin (10% spread on aggregated committed capacity + $299/mo gateway platform fee):**
  - Spread revenue: ~$320/mo + Platform fee: $299/mo = **$619/mo Gross Revenue per customer**
- **Direct Infra COGS (gateway routing proxy + logging):** ~$45/mo (~93% gross margin on platform/spread revenue, ~**$574/mo Gross Profit**)
- **Assumed Monthly Logo Churn:** 3.5% (average lifetime ≈ 28.5 months; conservatively modeled at **18 months** for early-stage SaaS)
- **Conservative 18-Month LTV:** 18 × $574 = **$10,332**

### Summary Ratios
- **Payback Period:** `< 1 month` (tool CAC) / `~2 months` (fully loaded CAC)
- **LTV : CAC Ratio:** **8.6 : 1** (fully loaded) — validating TokenTrim as a highly capital-efficient acquisition engine.