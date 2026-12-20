import { MODELS, getCheapestSmallModel, getModelById } from "./pricing";
import {
  LineCostBreakdown,
  ModelOptionComparison,
  ModelSpec,
  OptimizationReport,
  QualityRequirement,
  QualityTier,
  TaskType,
  WorkloadLine,
} from "./types";

export const METERLINE_COMMITTED_DISCOUNT = 0.2; // Flat 20% off list price
export const CACHE_HIT_RATE = 0.95;
export const CACHE_WRITE_RATE = 0.05;

// Assumed fraction of simple/boilerplate requests routable to a small model
// when the primary model is flagship or mid-tier.
export const ROUTING_EASY_SPLIT: Record<TaskType, number> = {
  chat: 0.3,
  classification: 0.3,
  summarisation: 0.3,
  rag: 0.3,
  code: 0.2,
  agentic: 0.2,
};

export interface AnalyzeOptions {
  stayOnCurrentProvider?: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getMinimumTier(requirement: QualityRequirement): QualityTier {
  switch (requirement) {
    case "frontier":
      return 3;
    case "good":
      return 2;
    case "cheapest":
      return 1;
  }
}

export function calcRawMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputTokensM * model.inputPer1M + outputTokensM * model.outputPer1M;
}

function buildTradeoffNote(
  candidate: ModelSpec,
  currentModel: ModelSpec,
  taskType: TaskType
): string {
  const tierLabel =
    candidate.taskQuality[taskType] === 3
      ? "Frontier tier"
      : candidate.taskQuality[taskType] === 2
        ? "Strong mid-tier"
        : "Economy tier";

  const notes: string[] = [tierLabel];

  if (candidate.id === currentModel.id) {
    notes.push("your current model");
  } else if (candidate.provider !== currentModel.provider) {
    notes.push(`requires switching provider to ${candidate.providerName}`);
  } else {
    notes.push("same provider, drop-in migration");
  }

  if (candidate.cachedInputPer1M === null) {
    notes.push("no prompt caching");
  }
  if (candidate.batchDiscount === 0) {
    notes.push("no dedicated Batch API");
  }

  return notes.join(" · ");
}

function buildLineReason(
  currentModel: ModelSpec,
  recommendedModel: ModelSpec,
  savings: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    totalMonthly: number;
  }
): string {
  if (savings.totalMonthly < 1) {
    return `${currentModel.name} is already cost-efficient for this workload with no meaningful optimization left.`;
  }

  const parts: string[] = [];
  if (recommendedModel.id !== currentModel.id && savings.downgrade > 0) {
    parts.push(`switching to ${recommendedModel.name}`);
  }
  if (savings.routing > 0) {
    parts.push("routing easy queries to a small model");
  }
  if (savings.caching > 0) {
    parts.push("enabling prompt caching on repeated prefixes");
  }
  if (savings.batch > 0) {
    parts.push("moving async traffic to Batch API");
  }

  if (parts.length === 0) {
    return `Keeping ${currentModel.name} with minor pricing optimizations saves $${round2(savings.totalMonthly)}/mo.`;
  }

  const joined =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

  return `Combining ${joined} cuts this line's bill by $${round2(savings.totalMonthly).toLocaleString()}/mo without dropping below your quality requirement.`;
}

export function analyzeWorkloadLine(
  line: WorkloadLine,
  options: AnalyzeOptions = {}
): LineCostBreakdown {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID: ${line.modelId}`);
  }

  const requests = Math.max(0, line.requestsPerMonth);
  const avgIn = Math.max(0, line.avgInputTokens);
  const avgOut = Math.max(0, line.avgOutputTokens);
  const prefixShare = clamp01(line.repeatedPrefixShare);
  const batchShare = clamp01(line.batchableShare);

  // Baseline: Cost 0 on current model
  const cost0 = calcRawMonthlyCost(currentModel, requests, avgIn, avgOut);

  // Lever 1: Model Downgrade (optionally restricted to current provider)
  const minTier = getMinimumTier(line.qualityRequirement);
  const candidatePool = options.stayOnCurrentProvider
    ? MODELS.filter((m) => m.provider === currentModel.provider)
    : MODELS;

  const eligibleModels = candidatePool
    .filter((m) => m.taskQuality[line.taskType] >= minTier)
    .map((model) => ({
      model,
      rawCost: calcRawMonthlyCost(model, requests, avgIn, avgOut),
    }))
    .sort((a, b) => a.rawCost - b.rawCost);

  const cheapestEligible = eligibleModels[0];
  const shouldDowngrade =
    cheapestEligible !== undefined && cheapestEligible.rawCost < cost0;

  const recommendedModel = shouldDowngrade
    ? cheapestEligible.model
    : currentModel;
  const cost1 = shouldDowngrade ? cheapestEligible.rawCost : cost0;
  const downgradeSavings = Math.max(0, cost0 - cost1);

  // Lever 2: Routing (strictly same-provider small model if stayOnCurrentProvider is enabled)
  let smallModel: ModelSpec;
  if (options.stayOnCurrentProvider) {
    const sameProviderSmall = MODELS.filter(
      (m) => m.provider === currentModel.provider && m.sizeTier === "small"
    );
    smallModel =
      sameProviderSmall.length > 0
        ? sameProviderSmall.reduce((cheapest, cur) =>
            cur.inputPer1M + cur.outputPer1M <
            cheapest.inputPer1M + cheapest.outputPer1M
              ? cur
              : cheapest
          )
        : recommendedModel;
  } else {
    smallModel = getCheapestSmallModel();
  }
  const smallRawCost = calcRawMonthlyCost(smallModel, requests, avgIn, avgOut);

  let routeShare = 0;
  if (recommendedModel.sizeTier !== "small" && smallRawCost < cost1) {
    routeShare = ROUTING_EASY_SPLIT[line.taskType];
  }

  let primaryPortionCost = cost1 * (1 - routeShare);
  const routedPortionCost = smallRawCost * routeShare;
  const cost2 = primaryPortionCost + routedPortionCost;
  const routingSavings = Math.max(0, cost1 - cost2);

  // Lever 3: Prompt Caching (applied strictly to non-routed traffic on recommendedModel)
  let cachingSavings = 0;
  if (recommendedModel.cachedInputPer1M !== null && prefixShare > 0) {
    const primaryInputTokensM =
      (requests * (1 - routeShare) * avgIn) / 1_000_000;
    const repeatedTokensM = primaryInputTokensM * prefixShare;

    const standardPrefixCost = repeatedTokensM * recommendedModel.inputPer1M;
    const cachedPrefixCost =
      repeatedTokensM *
      (CACHE_HIT_RATE * recommendedModel.cachedInputPer1M +
        CACHE_WRITE_RATE *
          recommendedModel.inputPer1M *
          recommendedModel.cacheWriteMultiplier);

    cachingSavings = Math.max(0, standardPrefixCost - cachedPrefixCost);
    primaryPortionCost = Math.max(0, primaryPortionCost - cachingSavings);
  }
  const cost3 = primaryPortionCost + routedPortionCost;

  // Lever 4: Batch Pricing (applied to post-cache primary cost + routed cost)
  const primaryBatchSavings =
    primaryPortionCost * batchShare * recommendedModel.batchDiscount;
  const routedBatchSavings =
    routedPortionCost * batchShare * smallModel.batchDiscount;
  const batchSavings = primaryBatchSavings + routedBatchSavings;

  const cost4 = Math.max(0, cost3 - batchSavings);

  // Lever 5: Meterline Committed Capacity (flat 20% off optimized spend)
  const meterlineCommitted = cost4 * METERLINE_COMMITTED_DISCOUNT;
  const cost5 = Math.max(0, cost4 - meterlineCommitted);

  const totalMonthlySavings =
    downgradeSavings + routingSavings + cachingSavings + batchSavings;
  const totalWithMeterline = totalMonthlySavings + meterlineCommitted;

  // Top 3 model options comparison
  const topOptions: ModelOptionComparison[] = eligibleModels
    .slice(0, 3)
    .map(({ model, rawCost }) => ({
      modelId: model.id,
      modelName: model.name,
      providerName: model.providerName,
      monthlyCost: round2(rawCost),
      qualityTier: model.taskQuality[line.taskType],
      tradeoff: buildTradeoffNote(model, currentModel, line.taskType),
    }));

  return {
    lineId: line.id,
    label: line.label,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    currentMonthlyCost: round2(cost0),
    optimizedMonthlyCost: round2(cost4),
    afterMeterlineCost: round2(cost5),
    savings: {
      downgrade: round2(downgradeSavings),
      routing: round2(routingSavings),
      caching: round2(cachingSavings),
      batch: round2(batchSavings),
      meterlineCommitted: round2(meterlineCommitted),
      totalMonthly: round2(totalMonthlySavings),
      totalWithMeterline: round2(totalWithMeterline),
    },
    reason: buildLineReason(currentModel, recommendedModel, {
      downgrade: downgradeSavings,
      routing: routingSavings,
      caching: cachingSavings,
      batch: batchSavings,
      totalMonthly: totalMonthlySavings,
    }),
    topOptions,
  };
}

export function analyzeWorkload(
  lines: WorkloadLine[],
  options: AnalyzeOptions = {}
): OptimizationReport {
  const results = lines.map((line) => analyzeWorkloadLine(line, options));

  const currentMonthly = results.reduce((s, r) => s + r.currentMonthlyCost, 0);
  const optimizedMonthly = results.reduce(
    (s, r) => s + r.optimizedMonthlyCost,
    0
  );
  const afterMeterlineMonthly = results.reduce(
    (s, r) => s + r.afterMeterlineCost,
    0
  );

  const downgrade = results.reduce((s, r) => s + r.savings.downgrade, 0);
  const routing = results.reduce((s, r) => s + r.savings.routing, 0);
  const caching = results.reduce((s, r) => s + r.savings.caching, 0);
  const batch = results.reduce((s, r) => s + r.savings.batch, 0);
  const meterlineCommitted = results.reduce(
    (s, r) => s + r.savings.meterlineCommitted,
    0
  );

  const monthlySavings = Math.max(0, currentMonthly - optimizedMonthly);
  const monthlySavingsWithMeterline = Math.max(
    0,
    currentMonthly - afterMeterlineMonthly
  );

  let recommendationBand: OptimizationReport["recommendationBand"] = "standard";
  if (monthlySavings >= 1000) {
    recommendationBand = "high";
  } else if (monthlySavings < 50) {
    recommendationBand = "already_efficient";
  }

  return {
    lines: results,
    totals: {
      currentMonthly: round2(currentMonthly),
      optimizedMonthly: round2(optimizedMonthly),
      afterMeterlineMonthly: round2(afterMeterlineMonthly),
      monthlySavings: round2(monthlySavings),
      annualSavings: round2(monthlySavings * 12),
      monthlySavingsWithMeterline: round2(monthlySavingsWithMeterline),
      annualSavingsWithMeterline: round2(monthlySavingsWithMeterline * 12),
      byLever: {
        downgrade: round2(downgrade),
        routing: round2(routing),
        caching: round2(caching),
        batch: round2(batch),
        meterlineCommitted: round2(meterlineCommitted),
      },
    },
    recommendationBand,
  };
}