## Day 1
2026-12-16
**Hours worked:** 2
**Shipped today:** Initialized the TokenTrim Next.js 16 + TypeScript + Tailwind project, resolved Vitest 5 / `@types/node` peer dependencies, configured ESLint, typecheck, Vitest, and GitHub Actions CI.
**Learned:** How Next.js App Router combines frontend pages (`app/page.tsx`) and backend endpoints (`app/api/*/route.ts`) in one root `app/` structure, and how to match Vitest path aliases with `tsconfig.json`.
**Stuck on:** Hit a peer dependency conflict between Vitest 5 and `@types/node@20`; fixed it by upgrading `@types/node` to `^24` to match local Node v24.
**Tomorrow:** Research official pricing & benchmark tiers for 6 LLM providers, create `PRICING_SOURCES.md` and `MODEL_TIERS.md`, and build the deterministic cost engine + unit tests.