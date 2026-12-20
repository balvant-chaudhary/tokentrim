import { describe, it, expect } from "vitest";
import { analyzeWorkload, analyzeWorkloadLine } from "@/lib/cost-engine";
import { WorkloadLine } from "@/lib/types";

describe("Deterministic Cost Engine", () => {
  it("calculates current monthly cost accurately from published token rates", () => {
    // GPT-6.3 Astra: $8/1M input, $40/1M output
    // 100k requests * 1,000 in = 100M input ($800) + 100k * 500 out = 50M output ($2,000) => $2,800
    const line: WorkloadLine = {
      id: "line-1",
      label: "Flagship Chat",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const result = analyzeWorkloadLine(line);
    expect(result.currentMonthlyCost).toBe(2800);
  });

  it("downgrades to the cheapest model that meets the quality tier without dropping below it", () => {
    const line: WorkloadLine = {
      id: "line-2",
      label: "Autonomous Agent",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 1_000,
      taskType: "agentic",
      qualityRequirement: "frontier", // Only Tier 3 agentic models allowed
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const result = analyzeWorkloadLine(line);
    // Should downgrade from Astra ($8/$40) to Claude Opus 5.5 or Gemini 4 Carbon ($4/$20), never to a Tier 1/2 small model
    expect(["claude-opus-5.5", "gemini-4-carbon"]).toContain(
      result.recommendedModelId
    );
    expect(result.savings.downgrade).toBeGreaterThan(0);
    expect(result.topOptions).toHaveLength(3);
  });

  it("does NOT double-count levers when downgrade, routing, caching, and batch all apply", () => {
    const line: WorkloadLine = {
      id: "line-3",
      label: "Support Bot",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good", // Downgrades to a much cheaper Tier 2 model
      repeatedPrefixShare: 0.75,
      batchableShare: 0.5,
    };

    const result = analyzeWorkloadLine(line);

    // 1. Exact waterfall identity: sum of levers must equal (current - optimized)
    const leverSum =
      result.savings.downgrade +
      result.savings.routing +
      result.savings.caching +
      result.savings.batch;

    expect(result.savings.totalMonthly).toBeCloseTo(leverSum, 1);
    expect(result.currentMonthlyCost - result.savings.totalMonthly).toBeCloseTo(
      result.optimizedMonthlyCost,
      1
    );

    // 2. Caching savings must be bounded by the DOWNGRADED model's input cost, never Astra's $3,200 input cost
    expect(result.savings.caching).toBeLessThan(100);
    expect(result.optimizedMonthlyCost).toBeGreaterThan(0);
  });

  it("respects provider limits: $0 caching when unsupported and $0 batch when no Batch API exists", () => {
    // Mistral Small 4 has cachedInputPer1M: null
    const noCacheLine: WorkloadLine = {
      id: "line-4a",
      label: "Mistral Small Job",
      provider: "mistral",
      modelId: "mistral-small-4",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 200,
      taskType: "code",
      qualityRequirement: "good",
      repeatedPrefixShare: 0.8,
      batchableShare: 0,
    };

    const noCacheResult = analyzeWorkloadLine(noCacheLine);
    if (noCacheResult.recommendedModelId === "mistral-small-4") {
      expect(noCacheResult.savings.caching).toBe(0);
    }

    // DeepSeek V4 Pro has batchDiscount: 0 (no dedicated Batch API)
    const noBatchLine: WorkloadLine = {
      id: "line-4b",
      label: "DeepSeek Coding",
      provider: "deepseek",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 10_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "code",
      qualityRequirement: "frontier", // DeepSeek V4 Pro is the cheapest Tier 3 code model
      repeatedPrefixShare: 0,
      batchableShare: 1.0,
    };

    const noBatchResult = analyzeWorkloadLine(noBatchLine);
    expect(noBatchResult.recommendedModelId).toBe("deepseek-v4-pro");
    // Only the routed 20% small-model portion gets batch discount; primary 80% on DeepSeek gets 0 batch discount
    expect(noBatchResult.savings.batch).toBeLessThan(1);
  });

  it("honestly flags an already-efficient workload under $50/month without inventing savings", () => {
    const line: WorkloadLine = {
      id: "line-5",
      label: "Small Ticket Tagger",
      provider: "groq",
      modelId: "llama-3.1-8b-instant",
      requestsPerMonth: 50_000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const report = analyzeWorkload([line]);
    expect(report.recommendationBand).toBe("already_efficient");
    expect(report.totals.monthlySavings).toBe(0);
    expect(report.lines[0].recommendedModelId).toBe("llama-3.1-8b-instant");
  });

  it("flags high-savings workloads (>=$1,000/mo) and applies Meterline 20% discount only on post-lever spend", () => {
    const line: WorkloadLine = {
      id: "line-6",
      label: "Enterprise RAG Pipeline",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 200_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 600,
      taskType: "rag",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.5,
      batchableShare: 0.25,
    };

    const report = analyzeWorkload([line]);
    expect(report.recommendationBand).toBe("high");
    expect(report.totals.monthlySavings).toBeGreaterThanOrEqual(1000);
    expect(report.totals.annualSavings).toBeCloseTo(
      report.totals.monthlySavings * 12,
      1
    );
    // Meterline 20% committed discount must equal 20% of optimizedMonthly (not currentMonthly)
    expect(report.totals.byLever.meterlineCommitted).toBeCloseTo(
      report.totals.optimizedMonthly * 0.2,
      1
    );
  });

  it("restricts downgrade and routing to the current provider when stayOnCurrentProvider is enabled", () => {
    const line: WorkloadLine = {
      id: "line-7",
      label: "OpenAI Locked Code Gen",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 25_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 600,
      taskType: "code",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.3,
      batchableShare: 0,
    };

    const result = analyzeWorkloadLine(line, { stayOnCurrentProvider: true });
    expect(result.recommendedModelId).toBe("gpt-6.2-sol");
    expect(result.topOptions.every((opt) => opt.providerName === "OpenAI")).toBe(
      true
    );
  });
});