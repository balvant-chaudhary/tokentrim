# Developer Log — TokenTrim by Meterline

A technical engineering log tracking architecture choices, implementation milestones, bugs encountered, and verified fixes across the 6-day build.

---

## Day 1 — Project Scaffold, Pricing Catalog & Deterministic Engine Foundation
**Focus:** Next.js 16 + TypeScript setup, provider pricing research, and pure-TS engine design.
- Initialized Next.js 16 (App Router, Turbopack), Tailwind CSS v4, ESLint, Vitest, and GitHub Actions CI.
- Documented verified pricing across 6 AI providers and 17 models (`PRICING_SOURCES.md`, `MODEL_TIERS.md`) and encoded them in `lib/pricing.ts` and `lib/types.ts`.
- Designed the strict 5-lever sequential waterfall in `lib/cost-engine.ts` (`Downgrade → Routing → Caching → Batch → Meterline 20%`) to eliminate double-counting across overlapping optimizations.

## Day 2 — Multi-Line Workload Form & Plain-English AI Intake
**Focus:** Manual workload workspace, `localStorage` draft sync, and Gemini extraction endpoint.
- Built `components/WorkloadWorkspace.tsx` with `useSyncExternalStore` (`lib/workload-storage.ts`) so form drafts persist across refreshes without SSR hydration mismatches.
- Implemented `/api/intake` (`app/api/intake/route.ts`) using `@google/genai`, strict Zod validation (`lib/intake-schema.ts`), prompt rules (`lib/intake-prompt.ts`), per-IP rate limiting (`lib/rate-limit.ts`), and a daily USD budget guard (`DAILY_LLM_BUDGET_USD`).
- Surfaced AI-estimated fields with explicit amber **`Inferred`** badges so users audit assumptions before running cost calculations.

## Day 3 — Unit Testing & Schema Hardening
**Focus:** Deterministic engine verification and edge-case coverage.
- Wrote automated Vitest suites (`tests/cost-engine.test.ts` and `tests/intake-schema.test.ts`) verifying baseline math, quality-tier floor enforcement, waterfall identity (zero double-counting), provider caching/batch caps, `<$50/mo` honest efficiency bands, and `≥$1,000/mo` high-savings bands.
- Hardened intake validation to reject mismatched provider/model pairs and enforce `MAX_INTAKE_CHARS` (2,000).

## Day 4 — Results Dashboard, Supabase Persistence & Dynamic OG Cards
**Focus:** Visual breakdown, shareable public URLs, and social preview cards.
- Built `components/ResultsView.tsx` and `components/LeverChart.tsx` (Recharts horizontal/vertical bar waterfall, headline KPI cards, per-line breakdowns, Top 3 model comparison tables, and conditional CTAs).
- Provisioned Supabase Postgres with two physically isolated RLS-protected tables (`public.reports` for anonymous snapshots, `public.leads` for private PII).
- Shipped `POST /api/reports` (server-side deterministic recomputation), `app/report/[id]/page.tsx` (wrapped in `<Suspense>` for Next.js 16 `cacheComponents`), and `app/api/og/route.tsx` (1200×630 PNG via `next/og`).
- **Bugs fixed:**
  - Resolved Dark Reader browser-extension SVG hydration mismatch warnings via `darkreader-lock` metadata.
  - Resolved Supabase `PGRST125` (`Invalid path specified in request URL`) caused by appending `/rest/v1` to `NEXT_PUBLIC_SUPABASE_URL` instead of using the bare `.supabase.co` origin.

## Day 5 — Lead Capture, Resend Emails & Same-Provider Realism Toggle
**Focus:** Transactional email delivery, vendor-lock realism, and production preparation.
- Built `components/LeadCaptureCard.tsx`, `app/api/leads/route.ts`, and `lib/email.ts` (lazy-instantiated Resend client so builds succeed without email credentials; persists leads to Supabase even if sandbox email delivery is restricted).
- Added the **"Stay on current provider only"** toggle across `lib/cost-engine.ts` (constraining both Lever 1 downgrade candidates and Lever 2 routing small-model pools strictly to the current provider), `/api/reports`, and `WorkloadWorkspace.tsx`, plus a 10th unit test.
- Added the visible **Methodology note** advising teams to benchmark 50–100 golden eval prompts before migrating production traffic.
- **Bug fixed:** Caught and fixed a missing provider filter on Lever 2 routing during same-provider mode so OpenAI/Anthropic-locked workloads never route to external providers.

## Day 6 — Live Vercel Deployment, Mobile Lighthouse Audit & Documentation
**Focus:** Production verification, accessibility optimization, customer discovery, and release docs.
- Deployed live to Vercel at `https://tokentrim-smoky.vercel.app` and smoke-tested all 5 production flows in Chrome Incognito.
- **Bugs fixed:**
  - Fixed Vercel build failure (`ERR_INVALID_URL` in `app/layout.tsx` `metadataBase`) by adding the `https://` scheme to `NEXT_PUBLIC_APP_URL`.
  - Paired explicit `htmlFor`/`id` bindings across all 9 dynamic workload line inputs/selects in `components/WorkloadWorkspace.tsx`, raising Mobile Lighthouse Accessibility from **88 → 100** (final scores: **99 Performance / 100 Accessibility / 100 Best Practices**).
- Conducted 3 developer feedback conversations (`CUSTOMER_CONVERSATIONS.md`), captured 4 production screenshots (`public/screenshots/`), recorded the walkthrough demo video, and finalized all 14 root documentation files.