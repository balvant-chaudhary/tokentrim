import { z } from "zod";
import { MODELS, getModelById } from "./pricing";

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

export const MAX_INTAKE_CHARS = 2000;

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your workload in at least 10 characters.")
    .max(
      MAX_INTAKE_CHARS,
      `Description must be under ${MAX_INTAKE_CHARS} characters.`
    ),
});

export const ExtractedLineSchema = z.object({
  label: z.string().min(1).max(80),
  provider: z.enum([
    "openai",
    "anthropic",
    "google",
    "mistral",
    "deepseek",
    "groq",
  ]),
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(1_000_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: z.enum([
    "chat",
    "classification",
    "summarisation",
    "code",
    "rag",
    "agentic",
  ]),
  qualityRequirement: z.enum(["frontier", "good", "cheapest"]),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()),
});

export const IntakeResponseSchema = z.object({
  lines: z.array(ExtractedLineSchema).min(1).max(10),
});

export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export function validateIntakeOutput(raw: unknown):
  | { success: true; data: IntakeResponse }
  | { success: false; error: string } {
  const parsed = IntakeResponseSchema.safeParse(raw);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue
        ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
        : "Invalid structured output from LLM",
    };
  }

  // Normalize provider to match the exact catalog entry for each validated modelId
  const normalizedLines = parsed.data.lines.map((line) => {
    const spec = getModelById(line.modelId);
    return {
      ...line,
      provider: spec ? spec.provider : line.provider,
    };
  });

  return { success: true, data: { lines: normalizedLines } };
}