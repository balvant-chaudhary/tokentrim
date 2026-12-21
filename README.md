# TokenTrim by Meterline — Deterministic LLM API Cost Auditor

**Live App:** https://tokentrim-smoky.vercel.app  
**Demo Video:** [Watch on YouTube](https://youtu.be/WzaaiDOwc6o)
**Mobile Lighthouse:** 99 Performance · 100 Accessibility · 100 Best Practices (Dec 21, 2026)

TokenTrim helps engineering teams and founders audit how much they are overpaying for LLM APIs across **6 providers and 17 models** (OpenAI, Anthropic, Google Gemini, DeepSeek, Mistral, and Groq-hosted Llama). Users can describe their stack in plain English or enter workload metrics manually, receive a **deterministic, zero-double-counting savings waterfall**, toggle same-provider constraints, generate **PII-free shareable report URLs** with dynamic Open Graph cards, and email permanent links via Resend.

---

## Screenshots

| Plain-English AI Intake & Inferred Badges | Deterministic Results & Lever Waterfall |
| :---: | :---: |
| ![AI Intake Form](public/screenshots/01-intake-form.png) | ![Results Dashboard](public/screenshots/02-results-dashboard.png) |

| Same-Provider Mode & Top 3 Model Tables | Dynamic 1200×630 Open Graph Card |
| :---: | :---: |
| ![Same-Provider Table & Lead Capture](public/screenshots/03-same-provider-table.png) | ![Dynamic OG Card](public/screenshots/04-og-card.png) |

---

## Key Features

1. **Plain-English AI Intake (`/api/intake`):** Powered by Gemini structured JSON extraction with Zod validation, server-side rate limiting, and a daily USD budget cap. Any estimated field is explicitly tagged **`Inferred`** in amber so users verify before calculating.
2. **Deterministic 5-Lever Cost Engine (`lib/cost-engine.ts`):** Pure TypeScript waterfall with **zero LLM involvement in math** and **zero double-counting**:
   - **Lever 1 — Model Downgrade:** Selects the cheapest model meeting the line's task-level quality tier (Tier 1–3).
   - **Lever 2 — Smart Routing:** Routes 30% of simple requests (20% for code/agentic) to a small model if the primary model is flagship/mid-tier.
   - **Lever 3 — Prompt Caching:** Applies provider-accurate cache hit rates (95% hit / 5% write including cache write multipliers) strictly to non-routed primary tokens; outputs `$0` when unsupported.
   - **Lever 4 — Batch API:** Applies provider batch discounts strictly to post-cache async volume; outputs `$0` where no Batch API exists (e.g., DeepSeek).
   - **Lever 5 — Meterline Committed Capacity:** Applies a flat 20% discount strictly to post-optimization spend (`cost4`).
3. **Realism Controls & Honest Recommendations:**
   - **Stay on current provider only** checkbox for teams with vendor/compliance lock-in (e.g., OpenAI-only or Anthropic-only drop-in migrations).
   - Conditional recommendation bands: **`≥ $1,000/mo`** surfaces Meterline gateway CTA; **`< $50/mo`** honestly tells the user their stack is already lean and offers a price-drop alert.
4. **PII-Free Shareable Reports & Dynamic OG Cards:**
   - `/api/reports` recomputes totals deterministically on the server and saves anonymous snapshots to Supabase `public.reports`.
   - `/report/[id]` streams public reports via Next.js 16 `<Suspense>` with dynamic Open Graph metadata pointing to `/api/og?id=[id]` (1200×630 PNG).
5. **Private Lead Capture + Transactional Email (`/api/leads`):**
   - Stores email, optional company/role/spend band in an RLS-locked `public.leads` table completely separate from public reports, and delivers permanent audit links via Resend.

---

## Tech Stack

- **Framework:** Next.js 16.5.2 (App Router, Turbopack, `cacheComponents: true`), React 19, TypeScript
- **Styling & Charts:** Tailwind CSS v4, Lucide Icons, Recharts
- **Database:** Supabase Postgres (`reports` + `leads` with Row Level Security)
- **AI Intake & Email:** Google Gemini API (`@google/genai`), Resend (`resend`)
- **Validation & Testing:** Zod, Vitest (10 unit tests), ESLint, GitHub Actions CI
- **Hosting:** Vercel (Production)

---

## Key Architecture & Product Decisions

- **LLM only for intake, never for math:** Financial calculations are 100% deterministic in `lib/cost-engine.ts`, tested by Vitest, and recomputed server-side before saving to Supabase so clients cannot tamper with public report numbers.
- **Strict PII isolation at the schema level:** Rather than filtering sensitive fields out of a shared table, `reports` and `leads` are physically separate tables. Public `/report/[id]` only ever queries `reports`.
- **Same-provider realism toggle:** Cross-provider flagship-to-challenger switches can show 85%–93% theoretical cuts that trigger CTO skepticism. Adding a 1-click same-provider constraint plus an explicit 50–100 prompt eval caveat turns theoretical ceilings into actionable engineering plans.
- **Graceful Resend sandbox fallback:** `/api/leads` persists leads to Supabase first and degrades gracefully if Resend's sandbox domain blocks an external recipient, guaranteeing zero lost leads.

---

## Local Setup

```bash
git clone [https://github.com/balvant-chaudhary/tokentrim.git](https://github.com/balvant-chaudhary/tokentrim.git)
cd tokentrim
npm install
cp .env.example .env.local