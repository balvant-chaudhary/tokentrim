import { describe, it, expect, beforeEach } from "vitest";
import { validateIntakeOutput } from "@/lib/intake-schema";
import {
  canSpendLlmBudget,
  recordLlmSpend,
  resetLimitsForTesting,
} from "@/lib/rate-limit";

describe("Plain-English LLM Intake Validation & Budget Safety", () => {
  beforeEach(() => {
    resetLimitsForTesting();
  });

  it("accepts a valid multi-line LLM JSON extraction and preserves inferredFields", () => {
    const validLlmJson = {
      lines: [
        {
          label: "Customer Support Bot",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_500,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good",
          repeatedPrefixShare: 0.7,
          batchableShare: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "qualityRequirement"],
        },
        {
          label: "Nightly Ticket Tagging",
          provider: "openai",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 200_000,
          avgInputTokens: 600,
          avgOutputTokens: 50,
          taskType: "classification",
          qualityRequirement: "cheapest",
          repeatedPrefixShare: 0.3,
          batchableShare: 1.0,
          inferredFields: ["avgInputTokens", "avgOutputTokens"],
        },
      ],
    };

    const result = validateIntakeOutput(validLlmJson);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.lines).toHaveLength(2);
      expect(result.data.lines[0].inferredFields).toContain("avgInputTokens");
    }
  });

  it("rejects hallucinated model IDs and out-of-range percentages so UI falls back to manual mode", () => {
    const badModelPayload = {
      lines: [
        {
          label: "Broken Output",
          provider: "openai",
          modelId: "gpt-99-hallucinated",
          requestsPerMonth: 10_000,
          avgInputTokens: 1_000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good",
          repeatedPrefixShare: 1.5, // invalid: > 1
          batchableShare: 0,
          inferredFields: [],
        },
      ],
    };

    const result = validateIntakeOutput(badModelPayload);
    expect(result.success).toBe(false);
  });

  it("blocks LLM calls once the hard $5/day spend ceiling is reached", () => {
    expect(canSpendLlmBudget(0.01)).toBe(true);
    // Simulate heavy usage exceeding $5.00/day (2M output tokens at $2.50/1M = $5.00)
    recordLlmSpend(0, 2_000_000);
    expect(canSpendLlmBudget(0.01)).toBe(false);
  });
});