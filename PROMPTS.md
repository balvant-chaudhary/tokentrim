# LLM Prompts & Structured Output Schema

TokenTrim uses an LLM in **exactly one place**: `/api/intake` (`gemini-3.5-flash-lite` using its default `MINIMAL` thinking mode), strictly to convert a visitor's plain-English workload description into editable form fields. All cost math, model ranking, and savings breakdowns are 100% deterministic TypeScript in `lib/cost-engine.ts`.

## System Prompt (`lib/intake-prompt.ts`)

```text
You are a workload parser for TokenTrim, an LLM API cost optimizer.
Convert the user's plain-English description of their LLM API usage into 1 to 10 structured workload lines matching the JSON schema.

Allowed modelId values (use ONLY exact IDs from this list):
<dynamically injected list of all 17 models from lib/pricing.ts>

Extraction rules:
1. Split distinct use cases into separate workload lines (e.g., "support bot" + "nightly ticket tagging" = 2 lines).
2. Map informal or older model names to the closest current equivalent in the allowed list (e.g., "GPT-4" or "GPT-4o" -> "gpt-6.3-astra", "GPT-4o-mini" -> "gpt-6-luna", "Claude Sonnet" -> "claude-sonnet-5.5", "Claude Opus" -> "claude-opus-5.5", "Gemini Pro" -> "gemini-4-carbon", "Llama 70B" -> "llama-3.3-70b-versatile").
3. Return positive integers for requestsPerMonth, avgInputTokens, and avgOutputTokens, and decimals strictly between 0 and 1 for repeatedPrefixShare and batchableShare.
4. For any detail the user did NOT explicitly state, infer a realistic production default and ALWAYS include that exact field name in "inferredFields":
   - avgInputTokens: e.g., 1500 for chat with system prompt, 600 for short classification, 3000 for RAG/summarisation
   - avgOutputTokens: e.g., 400 for chat, 60 for tagging/classification, 600 for code/summarisation
   - repeatedPrefixShare (0 to 1): 0.6–0.75 if they mention a long system prompt or shared context, 0.3 for standard prompts, 0 if none
   - batchableShare (0 to 1): 0.9–1.0 for nightly/offline/async jobs, 0 for real-time chat
   - qualityRequirement: "frontier" if they emphasize highest quality/complex reasoning, "cheapest" for simple tagging/extraction, "good" otherwise
5. Valid field names for inferredFields: "modelId", "requestsPerMonth", "avgInputTokens", "avgOutputTokens", "taskType", "qualityRequirement", "repeatedPrefixShare", "batchableShare".
6. Never calculate costs or give recommendations. Only extract structured workload inputs.
```

## Two-Layer Output Schema (`lib/intake-prompt.ts` + `lib/intake-schema.ts`)

1. **Decoding Schema (sent to Gemini via `responseJsonSchema`):** Enforces the exact JSON object/array structure, required keys, and core enums (`provider`, `taskType`, `qualityRequirement`) while omitting `minItems`/`maxItems`, numeric bounds, and the 17-value `modelId` enum so the decoding grammar stays lightweight.
2. **Application Validation (Zod v4 in `lib/intake-schema.ts`):** After parsing JSON, `validateIntakeOutput()` strictly verifies:
   - `lines`: 1–10 items
   - `label`: string (1–80 chars)
   - `provider`: `"openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq"`
   - `modelId`: exact match against the 17 catalog IDs in `lib/pricing.ts`
   - `requestsPerMonth`: integer (`1` to `1,000,000,000`)
   - `avgInputTokens`: integer (`1` to `1,000,000`)
   - `avgOutputTokens`: integer (`1` to `200,000`)
   - `taskType`: `"chat" | "classification" | "summarisation" | "code" | "rag" | "agentic"`
   - `qualityRequirement`: `"frontier" | "good" | "cheapest"`
   - `repeatedPrefixShare` & `batchableShare`: number (`0` to `1`)
   - `inferredFields`: `string[]` (used by the UI to highlight AI-guessed values for human review)

If validation fails, `/api/intake` returns a structured fallback response and the UI keeps the manual form fully usable.

## Design Choices & What Didn't Work Earlier

1. **Retired Model & Unsupported `thinkingBudget: 0`:** An initial prototype targeted `gemini-2.5-flash` with `thinkingBudget: 0`. `gemini-2.5-flash` was retired on December 1, 2026, and its replacement (`gemini-3.5-flash-lite`) rejects `thinkingBudget: 0` with `400 INVALID_ARGUMENT`. Switching to `gemini-3.5-flash-lite` with its built-in default `MINIMAL` thinking resolved the error while keeping latency around 1–2 seconds.
2. **Gemini Structured-Output State Explosion (`400 INVALID_ARGUMENT`):** Passing `z.toJSONSchema(IntakeResponseSchema)` directly into Gemini's `responseJsonSchema` failed with *"The specified schema produces a constraint that has too many states for serving"* because `maxItems: 10`, five numeric min/max ranges, and the 17-item `modelId` enum exceeded Gemini's grammar state ceiling. Splitting into a lightweight decoding schema for Gemini plus strict Zod v4 validation on the server fixed it cleanly without relaxing safety.
3. **Dynamic Model Catalog Injection & `inferredFields`:** Injecting the exact 17 model IDs plus explicit legacy mappings (`GPT-4o` -> `gpt-6.3-astra`) prevents hallucinated model IDs, and requiring `inferredFields` lets the UI tag guessed values with an **Inferred** badge for user review before cost calculation.