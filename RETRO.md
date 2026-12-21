# Project Retrospective — TokenTrim (6-Day Build)

## What Went Well
- **Deterministic core first:** Building and unit-testing `lib/pricing.ts` and `lib/cost-engine.ts` before the UI eliminated math bugs early and gave us confidence that no lever ever double-counted savings.
- **Fast iteration with clean boundaries:** Splitting AI extraction (`/api/intake`), deterministic math (`lib/cost-engine.ts`), public snapshots (`reports`), and private PII (`leads`) kept every route small, testable, and safe.
- **Realism upgrade driven by self-critique:** Noticing that flagship-to-challenger switches produced 93% theoretical cuts prompted us to build the **"Stay on current provider only"** toggle and methodology caveat—immediately making the product far more credible to real engineering leaders.
- **Mobile performance & accessibility polish:** Running Mobile Lighthouse caught unassociated `<label>` tags (88 Accessibility); pairing `htmlFor`/`id` pushed the live Vercel deployment to **99 Performance / 100 Accessibility / 100 Best Practices**.

## What Was Harder Than Expected
- **Next.js 16 `cacheComponents` & metadata rules:** Dynamic `params` inside `/report/[id]` had to be wrapped in `<Suspense>`, `next/og` had to run on the Node.js runtime, and omitting `https://` in Vercel's `NEXT_PUBLIC_APP_URL` broke `metadataBase` during build.
- **Supabase URL gotcha (`PGRST125`):** Copying the Data API URL with `/rest/v1` appended caused `@supabase/supabase-js` to request `/rest/v1/rest/v1/reports` until stripped to the bare `.supabase.co` origin.
- **Browser extension hydration noise:** Dark Reader injected inline SVG attributes before React hydration on `localhost:3000`; adding `darkreader-lock` metadata resolved it cleanly.
- **Customer discovery timing:** Prioritizing code and deployment left customer conversations late in the sprint; starting outreach on Day 2 with a clickable prototype would have surfaced pricing objections even earlier.

## What I Would Build Next (v2 Roadmap)
1. **Live pricing sync + price-drop cron job:** Automatically refresh provider pricing weekly and email `price_alert` subscribers when a model in their saved report gets cheaper.
2. **CSV / OpenAI & Anthropic billing export import:** Let teams upload an actual monthly usage CSV instead of estimating average tokens per request.
3. **Distributed rate limiting (Upstash Redis) & custom Resend domain:** Replace in-memory IP limiting and remove Resend sandbox recipient limits.
4. **Prompt eval starter pack:** Export a 20-line eval script comparing the user's current model against the recommended model on their own test prompts.