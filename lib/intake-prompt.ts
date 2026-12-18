import { MODELS } from "./pricing";

const MODEL_CATALOG_LINES = MODELS.map(
  (m) => `- ${m.id} (${m.providerName}, ${m.name}, tier:${m.sizeTier})`
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You are a workload parser for TokenTrim, an LLM API cost optimizer.
Convert the user's plain-English description of their LLM API usage into 1 to 10 structured workload lines matching the JSON schema.

Allowed modelId values (use ONLY exact IDs from this list):
${MODEL_CATALOG_LINES}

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
6. Never calculate costs or give recommendations. Only extract structured workload inputs.`;

// Lightweight structural schema for Gemini constrained decoding (avoids state-explosion
// from minItems/maxItems, numeric bounds, and large enums). Strict bounds and exact
// 17-model enum checks are enforced on the server by Zod in lib/intake-schema.ts.
export const INTAKE_RESPONSE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          provider: {
            type: "string",
            enum: [
              "openai",
              "anthropic",
              "google",
              "mistral",
              "deepseek",
              "groq",
            ],
          },
          modelId: { type: "string" },
          requestsPerMonth: { type: "integer" },
          avgInputTokens: { type: "integer" },
          avgOutputTokens: { type: "integer" },
          taskType: {
            type: "string",
            enum: [
              "chat",
              "classification",
              "summarisation",
              "code",
              "rag",
              "agentic",
            ],
          },
          qualityRequirement: {
            type: "string",
            enum: ["frontier", "good", "cheapest"],
          },
          repeatedPrefixShare: { type: "number" },
          batchableShare: { type: "number" },
          inferredFields: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "label",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchableShare",
          "inferredFields",
        ],
      },
    },
  },
  required: ["lines"],
};