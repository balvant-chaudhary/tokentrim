export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelSizeTier = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement =
  | "frontier"   // "must stay frontier"
  | "good"       // "good enough is fine"
  | "cheapest";  // "cheapest that works"

// 3 = Frontier quality, 2 = Strong mid-tier quality, 1 = Economy/fast quality
export type QualityTier = 1 | 2 | 3;

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  sizeTier: ModelSizeTier;
  inputPer1M: number;           // USD per 1M input tokens
  outputPer1M: number;          // USD per 1M output tokens
  cachedInputPer1M: number | null; // USD per 1M cached read tokens (null if unsupported)
  cacheWriteMultiplier: number; // e.g., 1.25 for Anthropic 5m write, 1.0 if free/automatic
  batchDiscount: number;        // 0.5 = 50% off standard price; 0 = no batch API
  contextWindow: number;
  taskQuality: Record<TaskType, QualityTier>;
  pricingUrl: string;
}

export interface WorkloadLine {
  id: string;
  label: string;                // e.g., "Support Chat Bot"
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number;  // 0 to 1 (e.g., 0.6 = 60% repeated system prompt)
  batchableShare: number;       // 0 to 1 (e.g., 0.8 = 80% can wait up to 24 hours)
  inferredFields?: string[];    // Tracks fields inferred by Plain-English AI intake
}

export interface ModelOptionComparison {
  modelId: string;
  modelName: string;
  providerName: string;
  monthlyCost: number;
  qualityTier: QualityTier;
  tradeoff: string;
}

export interface LineCostBreakdown {
  lineId: string;
  label: string;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  afterMeterlineCost: number;
  savings: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    meterlineCommitted: number;
    totalMonthly: number;       // Sum of levers BEFORE Meterline committed discount
    totalWithMeterline: number; // Including Meterline's 20% committed discount
  };
  reason: string;
  topOptions: ModelOptionComparison[];
}

export interface OptimizationReport {
  lines: LineCostBreakdown[];
  totals: {
    currentMonthly: number;
    optimizedMonthly: number;
    afterMeterlineMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    monthlySavingsWithMeterline: number;
    annualSavingsWithMeterline: number;
    byLever: {
      downgrade: number;
      routing: number;
      caching: number;
      batch: number;
      meterlineCommitted: number;
    };
  };
  recommendationBand: "high" | "standard" | "already_efficient";
}