# Testing & Verification Report — TokenTrim

## 1. Automated Unit Test Suite (`npm test`)

TokenTrim runs **10 automated unit tests** via **Vitest** across 2 test files (plus ESLint, Next.js Typegen + TypeScript strict check, and production build checks in GitHub Actions CI on every push to `main`).

### `tests/cost-engine.test.ts` (7 Tests)
1. **Baseline raw spend accuracy:** Verifies exact monthly input/output token multiplication (`GPT-6.3 Astra`: 100k reqs × 1k in / 500 out = `$2,800/mo`).
2. **Quality-tier floor enforcement:** Confirms a `frontier` agentic workload downgrades only to Tier 3 agentic models and never drops to Tier 1/2 models; verifies `topOptions` returns 3 ranked alternatives.
3. **Zero double-counting waterfall identity:** Confirms `downgrade + routing + caching + batch === currentMonthlyCost - optimizedMonthlyCost` when all four levers are active simultaneously, and verifies caching savings are bounded by the *downgraded* model's input cost.
4. **Provider capability limits:** Verifies `$0` caching savings for models without prompt caching (`mistral-small-4`) and `$0` primary batch savings for providers without a Batch API (`deepseek-v4-pro`).
5. **Honest already-efficient detection:** Verifies low-cost small-model workloads trigger `recommendationBand: "already_efficient"` with `$0` invented savings.
6. **High-savings threshold & Meterline scope:** Verifies `≥ $1,000/mo` triggers `recommendationBand: "high"` and confirms Meterline's 20% committed discount applies strictly to `optimizedMonthly` (post-lever spend), never raw `currentMonthly`.
7. **Same-provider realism constraint:** Verifies `stayOnCurrentProvider: true` restricts both downgrade recommendations and `topOptions` strictly to the current provider (`gpt-6.3-astra` → `gpt-6.2-sol`, all options OpenAI).

### `tests/intake-schema.test.ts` (3 Tests)
8. **Valid multi-line extraction parsing:** Confirms realistic Gemini JSON output parses cleanly into validated `WorkloadLine` payloads.
9. **Provider/model cross-validation:** Rejects mismatched provider-model pairs (e.g., `provider: "openai"` with an Anthropic `modelId`) and invalid ranges.
10. **Length & boundary validation:** Enforces `MAX_INTAKE_CHARS` (2,000) and minimum description length constraints.

## 2. CI & Quality Checks

| Check | Command | Latest Status |
| :--- | :--- | :--- |
| Linting | `npm run lint` | Passed (0 errors) |
| Type Checking | `npm run typecheck` | Passed (`next typegen && tsc --noEmit`) |
| Unit Tests | `npm test` | Passed (10/10 across 2 files) |
| Production Build | `npm run build` | Passed (Next.js 16.5.2 Turbopack) |

## 3. Production Smoke Tests (`https://tokentrim-smoky.vercel.app`)

Verified end-to-end in Chrome Incognito on December 21, 2026:
- **Plain-English AI Intake:** Sample #2 extracted 2 workload lines with amber `Inferred` badges (`POST /api/intake` → `200`).
- **Same-Provider Toggle:** Toggling on recalculated Sample #2 from `$2,820/mo → $573.31/mo` using strictly Anthropic (`Claude Sonnet 5.5`) and OpenAI (`GPT-6.2 Sol`) drop-ins.
- **Public Shareable Report:** `/report/f7c2ca9b5ab855bb` loaded cleanly from Supabase with the `Personal & company info stripped` badge and zero lead PII.
- **Dynamic OG Image:** `/api/og?id=f7c2ca9b5ab855bb` rendered a 1200×630 PNG displaying `$29,796/yr` savings (`Current: $2,560/mo → Optimized: $77/mo`).
- **Lead Capture & Email:** Submitted lead persisted to `public.leads` in Supabase and delivered a live Resend email linking to the production report URL.

## 4. Mobile Lighthouse Audit

Measured December 21, 2026 on `https://tokentrim-smoky.vercel.app/` (Emulated Moto G Power, Slow 4G, Incognito):
- **Performance:** **99** / 100 (FCP 0.9 s · LCP 0.9 s · TBT 120 ms · CLS 0 · Speed Index 1.5 s)
- **Accessibility:** **100** / 100 *(improved from 88 → 100 after pairing `htmlFor`/`id` labels across all workload line inputs/selects)*
- **Best Practices:** **100** / 100