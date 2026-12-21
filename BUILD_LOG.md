## Day 1
2026-12-16
**Hours worked:** 2
**Shipped today:** Initialized the TokenTrim Next.js 16 + TypeScript + Tailwind project, resolved Vitest 5 / `@types/node` peer dependencies, configured ESLint, typecheck, Vitest, and GitHub Actions CI.
**Learned:** How Next.js App Router combines frontend pages (`app/page.tsx`) and backend endpoints (`app/api/*/route.ts`) in one root `app/` structure, and how to match Vitest path aliases with `tsconfig.json`.
**Stuck on:** Hit a peer dependency conflict between Vitest 5 and `@types/node@20`; fixed it by upgrading `@types/node` to `^24` to match local Node v24.
**Tomorrow:** Research official pricing & benchmark tiers for 6 LLM providers, create `PRICING_SOURCES.md` and `MODEL_TIERS.md`, and build the deterministic cost engine + unit tests.

## Day 2
2026-12-17
**Hours worked:** 4
**Shipped today:** Created `lib/types.ts` and the verified 17-model, 6-provider pricing catalog (`lib/pricing.ts`), wrote `PRICING_SOURCES.md` and `MODEL_TIERS.md`, built the deterministic 5-lever waterfall cost engine (`lib/cost-engine.ts`) with 6 unit tests (`tests/cost-engine.test.ts`), and added Zod v4 intake validation (`lib/intake-schema.ts`) plus IP rate limiting & the $5/day LLM budget cap (`lib/rate-limit.ts`) with 3 tests (`tests/intake-schema.test.ts`).
**Learned:** How sequential lever waterfalls prevent double-counting across downgrade, routing, caching, and batch discounts, and how to validate LLM outputs against strict model ID enums in Zod v4.
**Stuck on:** Handling provider-specific pricing quirks accurately (Anthropic's 1.25x cache write fee and DeepSeek lacking a dedicated Batch API), and remembering to update `BUILD_LOG.md` before pushing the first Day 2 commit.
**Tomorrow:** Build `/api/intake` with Gemini structured JSON output + fallback, document `PROMPTS.md`, and build the multi-line Workload Input Form with `localStorage` persistence.

## Day 3
2026-12-18
**Hours worked:** 3.5
**Shipped today:** Built `/api/intake` using `@google/genai` (`gemini-3.5-flash-lite` structured JSON output, 12s timeout, IP rate limiting, $5/day budget cap, and manual fallback), created `lib/intake-prompt.ts`, `lib/workload-storage.ts`, `components/WorkloadWorkspace.tsx`, updated `app/page.tsx` and `app/layout.tsx`, and wrote `PROMPTS.md`.
**Learned:** Why Gemini constrained decoding hits state-explosion limits with large enums and numeric bounds (requiring a lightweight decoding schema + strict server-side Zod v4 validation), how `useSyncExternalStore` keeps `localStorage` SSR-safe, and why `app/layout.tsx` must export both `metadata` and `RootLayout`.
**Stuck on:** Hit `400 INVALID_ARGUMENT` errors from Gemini (`gemini-2.5-flash` retired, `thinkingBudget: 0` unsupported on `gemini-3.5-flash-lite`, and `z.toJSONSchema()` exceeding schema state limits), implicit-`any` errors before creating `lib/workload-storage.ts`, and briefly overwrote `RootLayout` in `app/layout.tsx`.
**Tomorrow:** Build the full Results Page with Recharts lever chart, per-line Top 3 model comparison, >$1k Meterline vs. <$50 honest CTAs, Supabase Postgres persistence, `/report/[id]`, and dynamic OG image (`/api/og`).

## Day 4
2026-12-19
**Hours worked:** 3
**Shipped today:** Built the full Results Dashboard (`components/ResultsView.tsx`) with Recharts lever waterfall chart (`components/LeverChart.tsx`), per-line breakdowns, Top 3 model comparison tables, conditional >$1k Meterline and <$50 honest banners, set up Supabase Postgres (`reports` and `leads` tables with RLS), added server-side report saving (`app/api/reports/route.ts`), public shareable report page (`app/report/[id]/page.tsx`), and dynamic Open Graph image generation (`app/api/og/route.tsx`).
**Learned:** How Next.js 16 `cacheComponents` works with dynamic `params` inside `<Suspense>`, how separating `reports` and `leads` tables prevents PII leaks on public URLs, and why theoretical 90%+ savings estimates need clear same-provider alternatives and eval caveats to feel credible to real CTOs.
**Stuck on:** Hit a Dark Reader browser extension hydration warning (fixed with `darkreader-lock` metadata) and a Supabase `PGRST125` error caused by including `/rest/v1` in `NEXT_PUBLIC_SUPABASE_URL` (fixed by using the bare project origin URL).
**Tomorrow:** Wire up Lead Capture (email + optional company/role/spend band + "notify me when prices drop") with Supabase + Resend emails, add a "stay on current provider" toggle/realism caveat, deploy live to Vercel, and run Lighthouse mobile audits.

## Day 5
2026-12-20
**Hours worked:** 3
**Shipped today:** Added Lead Capture (`components/LeadCaptureCard.tsx`, `app/api/leads/route.ts`) saving private leads into Supabase's `leads` table and delivering permanent report URLs via Resend (`lib/email.ts`), implemented the "Stay on current provider only" realism toggle across `lib/cost-engine.ts`, `/api/reports`, and the UI with a new unit test (10/10 passing), added the eval-benchmark methodology caveat, and wired conditional CTA links directly to the lead form.
**Learned:** How to lazy-instantiate Resend inside server handlers so CI/builds succeed without email keys, how to handle Resend sandbox restrictions gracefully so leads always persist to Postgres even if external delivery is blocked, and how constraining both downgrade and routing pools to the current provider gives vendor-locked teams realistic drop-in estimates.
**Stuck on:** Initially forgot to restrict the Level 2 routing small-model pool to the current provider when `stayOnCurrentProvider` was enabled, and missed wiring `LeadCaptureCard` and the `#lead-capture-form` anchors on the first pass of `ResultsView.tsx`.
**Tomorrow:** Write all remaining engineering & entrepreneurial documentation (`README.md`, `ARCHITECTURE.md`, `TESTS.md`, `RETRO.md`, `CUSTOMER_CONVERSATIONS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`), capture screenshots + demo video, verify Lighthouse mobile scores, and submit.

## Day 6
2026-12-21
**Hours worked:** 3
**Shipped today:** Deployed TokenTrim live to Vercel (`https://tokentrim-smoky.vercel.app`), fixed a missing `https://` scheme in `NEXT_PUBLIC_APP_URL` during initial redeploy, smoke-tested all 5 production flows in Incognito (AI intake, same-provider toggle, public shareable report, dynamic 1200×630 OG PNG, and Resend email delivery), fixed unassociated form labels in `WorkloadWorkspace.tsx` to lift Mobile Lighthouse Accessibility from 88 to 100 (final scores: 99 Performance / 100 Accessibility / 100 Best Practices), captured screenshots and a 90s demo video, and completed all engineering and entrepreneurial documentation.
**Learned:** How `new URL()` in Next.js `metadataBase` enforces strict protocol schemes at build time, how missing `htmlFor`/`id` bindings cost 12 Lighthouse Accessibility points on dynamic multi-line forms, and how to pair engineering metrics with GTM and unit-economics models.
**Stuck on:** Initial Vercel production build failed with `ERR_INVALID_URL` because `NEXT_PUBLIC_APP_URL` lacked `https://`, and the first Mobile Lighthouse pass scored 88 on Accessibility until all 9 workload form fields were explicitly linked via `htmlFor`/`id`.
**Tomorrow:** Post-submission follow-up: complete additional developer outreach, verify a custom domain on Resend for external email delivery, and collect real usage analytics.