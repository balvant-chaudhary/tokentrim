# Model Quality Tiers by Task Type

Every model recommendation in TokenTrim is deterministic and governed by the `taskQuality` matrix in `lib/pricing.ts`. Models are assigned a numeric tier (`3`, `2`, or `1`) **per task type**, so a small model can qualify for high-volume ticket classification without ever being recommended for complex multi-step agentic workflows.

## Tier Definitions & User Mapping

| User Quality Requirement | Minimum Required Tier | Meaning |
| :--- | :--- | :--- |
| **Must stay frontier** (`frontier`) | **Tier 3** | Top-tier reasoning, instruction following, coding accuracy, and long-horizon tool reliability. |
| **Good enough is fine** (`good`) | **Tier 2** | Strong production quality with low error rates for standard business workloads. |
| **Cheapest that works** (`cheapest`) | **Tier 1** | Economy / ultra-fast models acceptable for high-volume, structured, or tolerance-friendly tasks. |

---

## Task-by-Task Quality Matrix

| Model | Provider | Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **GPT-6.3 Astra** | OpenAI | 3 | 3 | 3 | 3 | 3 | 3 |
| **GPT-6.2 Sol** | OpenAI | 3 | 3 | 3 | 3 | 3 | 2 |
| **GPT-6 Luna** | OpenAI | 2 | 2 | 2 | 1 | 2 | 1 |
| **Claude Opus 5.5** | Anthropic | 3 | 3 | 3 | 3 | 3 | 3 |
| **Claude Sonnet 5.5** | Anthropic | 3 | 3 | 3 | 3 | 3 | 2 |
| **Claude Haiku 5.5** | Anthropic | 2 | 2 | 2 | 1 | 2 | 1 |
| **Gemini 4 Carbon** | Google | 3 | 3 | 3 | 3 | 3 | 3 |
| **Gemini 4 Hydrogen** | Google | 3 | 3 | 3 | 2 | 3 | 2 |
| **Gemini 2.5 Flash-Lite** | Google | 2 | 2 | 2 | 1 | 2 | 1 |
| **Mistral Large 4** | Mistral | 3 | 3 | 3 | 2 | 3 | 2 |
| **Mistral Small 4** | Mistral | 2 | 2 | 2 | 2 | 2 | 1 |
| **Ministral 3 3B** | Mistral | 1 | 2 | 1 | 1 | 1 | 1 |
| **DeepSeek V4 Pro** | DeepSeek | 3 | 3 | 3 | 3 | 3 | 2 |
| **DeepSeek V4.1 Flash** | DeepSeek | 2 | 3 | 2 | 2 | 2 | 1 |
| **Llama 3.3 70B Versatile** | Groq | 2 | 3 | 2 | 2 | 2 | 1 |
| **GPT-OSS 120B** | Groq | 2 | 2 | 2 | 2 | 2 | 1 |
| **Llama 3.1 8B Instant** | Groq | 1 | 2 | 1 | 1 | 1 | 1 |

---

## Sources & Evidence for Placement

1. **Provider Official Positioning & Model Cards:**
   - **OpenAI:** GPT-6.3 Astra (frontier reasoning/agentic), GPT-6.2 Sol (general & coding workhorse), GPT-6 Luna (high-volume everyday & routing) — https://developers.openai.com/api/docs/models
   - **Anthropic:** Claude Opus 5.5 ("long-running agentic coding and knowledge work"), Claude Sonnet 5.5 ("best combination of speed and intelligence"), Claude Haiku 5.5 ("high-volume, latency-sensitive tasks such as classification, extraction, and routing") — https://platform.claude.com/docs/en/about-claude/pricing
   - **Google Gemini:** Gemini 4 Carbon (flagship reasoning & agentic), Gemini 4 Hydrogen (balanced high-throughput Flash tier), Gemini 2.5 Flash-Lite (cost-optimized lightweight tier) — https://ai.google.dev/gemini-api/docs/models
   - **Mistral:** Mistral Large 4 (flagship generalist & coding, 1M context), Mistral Small 4 (efficient mid-tier), Ministral 3 3B (edge/simple classification) — https://docs.mistral.ai/getting-started/models/
   - **DeepSeek:** DeepSeek V4 Pro (hard reasoning and competitive coding, 1M context) and DeepSeek V4.1 Flash (fast general-purpose & classification with thinking/non-thinking modes) — https://api-docs.deepseek.com/quick_start/pricing/
   - **Groq (Hosted Open-Weight):** Llama 3.3 70B Versatile, GPT-OSS 120B, and Llama 3.1 8B Instant — https://console.groq.com/docs/models

2. **Public Leaderboards & Benchmarks Referenced:**
   - **LMArena (Chatbot Arena) Leaderboard** (overall chat & instruction-following Elo): https://lmarena.ai/
   - **SWE-bench Verified** (real-world software engineering & code generation): https://www.swebench.com/
   - **Artificial Analysis Quality Index** (independent cross-provider quality vs. price comparisons): https://artificialanalysis.ai/

---

## Where Engineering Judgment Was Required

1. **Strict Gate on `agentic` (Tier 3 Reserved for Top 3 Flagships Only):** Multi-step tool calling compounds small error rates across turns (a 95% per-step accuracy drops to ~60% over 10 steps). Even strong mid-tier models like Claude Sonnet 5.5, GPT-6.2 Sol, and DeepSeek V4 Pro are placed at **Tier 2** for `agentic` so users who select *"must stay frontier"* on an agentic workflow are never aggressively downgraded into a brittle model.
2. **Generous Downgrades on `classification`:** Structured tagging, intent routing, and entity extraction have narrow output spaces where smaller/fast models (DeepSeek V4.1 Flash, Llama 3.3 70B, GPT-6 Luna, Claude Haiku 5.5, Llama 3.1 8B) routinely achieve near-frontier accuracy at 10×–100× lower cost.
3. **Code Generation Tier Split:** Mid-tier models with proven SWE-bench coding performance (GPT-6.2 Sol, Claude Sonnet 5.5, DeepSeek V4 Pro) earn **Tier 3** on `code`, whereas general-purpose mid-tier models (Gemini 4 Hydrogen, Mistral Large 4) are held at **Tier 2** unless the user chooses *"good enough is fine"*.