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
**Shipped today:** Built the verified 6-provider pricing catalog (`lib/pricing.ts`), documented `PRICING_SOURCES.md` and `MODEL_TIERS.md`, implemented the deterministic non-double-counting cost engine (`lib/cost-engine.ts`), added Zod v4 intake validation (`lib/intake-schema.ts`) and IP/daily-budget rate limiting (`lib/rate-limit.ts`), and wrote 9 unit tests (10 total passing).
**Learned:** How sequential lever waterfalls prevent double-counting between downgrade, routing, caching, and batch discounts, and how to validate LLM outputs against strict model ID enums with Zod v4.
**Stuck on:** (Write honestly what tripped you up today, or "None.")
**Tomorrow:** Build `/api/intake` with Gemini structured JSON output + fallback, document `PROMPTS.md`, and build the multi-line Workload Input Form with `localStorage` persistence.