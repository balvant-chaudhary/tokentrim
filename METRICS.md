# Product & Engineering Metrics — TokenTrim

## 1. North Star Metric
**Qualified High-Savings Leads Generated per Week (`lead_type = 'meterline_call'` with ≥ $1,000/mo calculated savings).**  
This directly measures whether TokenTrim attracts Meterline's real ICP and delivers enough trust to trigger a sales conversation.

---

## 2. Product Funnel KPIs

| Stage | Metric | Definition | 30-Day Target |
| :--- | :--- | :--- | :---: |
| **Activation** | Audit Completion Rate | `% of visitors who click "Calculate My LLM Savings"` | ≥ 45% |
| **AI Intake Adoption** | Plain-English Parse Rate | `% of completed audits initiated via /api/intake` | ≥ 50% |
| **Trust / Realism** | Same-Provider Toggle Usage | `% of calculated audits exploring same-provider mode` | 20% – 35% |
| **Viral Sharing** | Report Share Rate | `reports created (/api/reports) ÷ completed audits` | ≥ 15% |
| **Conversion** | Lead Capture Rate | `leads submitted (/api/leads) ÷ completed audits` | ≥ 8% |
| **Lead Quality** | High-Intent Share | `% of leads where recommendationBand === 'high'` | ≥ 40% |
| **Retention Loop** | Price-Alert Opt-in | `% of already_efficient users subscribing to price alerts` | ≥ 20% |

---

## 3. Technical & Reliability SLIs (Current Baseline)

| Metric | Measurement Source | Target | Verified Dec 21, 2026 |
| :--- | :--- | :---: | :---: |
| **Mobile Lighthouse Performance** | Chrome Lighthouse (Moto G Power, Slow 4G) | ≥ 85 | **99** |
| **Mobile Lighthouse Accessibility** | Chrome Lighthouse | ≥ 90 | **100** |
| **Mobile Lighthouse Best Practices** | Chrome Lighthouse | ≥ 90 | **100** |
| **Largest Contentful Paint (LCP)** | Lighthouse Mobile | < 2.5 s | **0.9 s** |
| **Cumulative Layout Shift (CLS)** | Lighthouse Mobile | < 0.1 | **0** |
| **Cost Engine Accuracy** | Vitest CI (`tests/cost-engine.test.ts`) | 100% pass | **10/10 passing** |
| **AI Intake Daily Budget Cap** | Server guard (`DAILY_LLM_BUDGET_USD`) | ≤ $5/day | Enforced |
| **PII Leakage on Public Reports** | Schema isolation (`reports` vs `leads`) | 0 incidents | Verified |

---

## 4. Instrumentation Plan (Next Sprint)
- Enable **Vercel Web Analytics** + **Speed Insights** for real-user Core Web Vitals and funnel drop-off tracking.
- Log anonymized event counts (`intake_parsed`, `audit_calculated`, `same_provider_toggled`, `report_shared`, `lead_submitted`) to measure exact conversion rates without tracking personal identities.