# Customer Discovery Conversations — TokenTrim

> **Status:** Updated December 21, 2026. All three entries below reflect genuine outreach and product feedback collected from developers and AI/ML builders testing the live deployment at `https://tokentrim-smoky.vercel.app`.

## Outreach Questions Used
1. Which LLM APIs/models have you used in projects or production (and roughly what is your monthly scale/spend)?
2. After testing your workload (or a sample workload) on TokenTrim, did the savings estimate feel believable or too aggressive?
3. What is the biggest hesitation stopping you from switching to a cheaper model in production?

---

## Conversation #1 — Aman Agrahari
- **Profile:** Developer @ GDG JSS
- **Date & Channel:** 2026-12-21 · Direct Message
- **Workload / Stack Tested:** Tested a multi-line SaaS scenario (80k/month RAG queries on Claude Opus with 4k shared context + 25k/month code generation calls)
- **Key Quote:** *"The saving being more than 90% feels a bit unreal honestly."*
- **Primary Objection / Blocker:** Performance and output quality are the #1 priority before switching models; cost matters significantly, but an aggressive >90% headline cut triggers skepticism unless quality parity is proven.
- **Product Takeaway:** Directly validates why TokenTrim exposes the **"Stay on current provider only"** realism toggle and a visible **Methodology note** recommending 50–100 golden eval prompts before migrating production traffic.

---

## Conversation #2 — Ishan Vatsa
- **Profile:** EDC Member · Data Science & AI/ML Builder
- **Date & Channel:** 2026-12-21 · Direct Message
- **Current Stack & Spend:** Experimented with Groq (Llama models) for AI/LLM projects; prototype-level usage with no significant production spend yet.
- **Key Quote:** *"The approach looks promising and believable, especially with model downgrades, prompt caching, and batch pricing. I need to verify the token-volume assumptions before commenting on a savings estimate."*
- **Primary Objection / Blocker:** Model accuracy, output quality, and latency regressions—plus needing transparent token-volume assumptions before trusting a projected dollar figure.
- **Product Takeaway:** Confirms that making AI-estimated token counts explicitly editable with amber **`Inferred`** badges (rather than hiding assumptions inside a black box) builds trust, and supports adding **CSV/billing import** in v2 so users don't have to guess token volumes.

---

## Conversation #3 — Prateek Yadav
- **Profile:** AI/ML Lead @ GDG JSS
- **Date & Channel:** 2026-12-21 · WhatsApp
- **Current Stack & Spend:** Mostly Groq and Hugging Face models for RAG and GenAI projects; experimental/small scale with low API spend.
- **Key Quotes:**
  - *"The pricing calculations look correct, but 93% savings feels a bit aggressive. Most of it seems to come from switching expensive models to cheaper alternatives, which may not offer the same level of performance. The same-vendor 79% savings feels more realistic."*
  - *"I would like to see quality-aware cost comparisons that separate caching and prompt optimization from model downgrades."*
  - *"I would want to test the suggested models on my own prompts first and compare answer quality, JSON outputs, tool calling and latency. I would also be concerned about data privacy and compliance when switching providers. Showing realistic low/likely/high savings estimates and an option to test with our own prompts would make me trust the tool more."*
- **Primary Objection / Blocker:** Structured output (JSON) reliability, tool-calling parity, latency differences, and data privacy/compliance risk when moving across providers.
- **Product Takeaway:** Strongest validation of our same-vendor toggle (`79%` felt believable where `93%` felt aggressive) and yielded four high-value v2 features: (1) **low / likely / high savings confidence bands**, (2) a **"Keep my model — caching & batch only"** view, (3) **compliance/data-residency badges** (SOC 2 / Zero Data Retention) in the Top 3 model table, and (4) a **prompt-eval starter script** to test candidate models on the user's own prompts.

---

## Synthesis: Patterns Across All 3 Conversations

| Theme | Signal Observed | Product Decision |
| :--- | :--- | :--- |
| **90%+ Cross-Provider Headlines Trigger Skepticism** | 2 of 3 builders flagged >90% savings as "unreal" or "aggressive," while same-vendor savings (79%) felt immediately credible. | **Shipped (v1):** Added **"Stay on current provider only"** toggle and explicit upper-bound **Methodology note**.<br>**Planned (v2):** Display conservative / likely / aggressive savings bands and a "zero-model-change" (caching + batch only) tab. |
| **Quality, Latency & Compliance Beat Raw Token Price** | All 3 cited accuracy/performance, JSON/tool-calling stability, latency, and privacy/compliance as primary migration blockers. | **Shipped (v1):** Task-specific quality tier floors (Tier 1–3) + Top 3 trade-off tables.<br>**Planned (v2):** Add latency (TTFT/tok/s), tool-calling support, and SOC 2 / ZDR compliance flags per model, plus a downloadable eval harness. |
| **Assumptions Must Be Auditable** | Builders want to verify token volume and separate downgrade savings from caching/batch savings before acting. | **Shipped (v1):** Amber **`Inferred`** badges on every AI-guessed field and separate per-lever waterfall bars (Downgrade, Routing, Caching, Batch, Meterline).<br>**Planned (v2):** Direct OpenAI/Anthropic billing CSV upload to eliminate token estimation. |
| **Early/Prototype Builders Are Honest Non-Buyers Today** | 2 of 3 currently run Groq/Hugging Face at low experimental spend. | **Shipped (v1):** `<$50/mo` already-efficient banner avoids fake savings and captures low-friction `price_alert` leads instead of pushing an irrelevant enterprise call. |