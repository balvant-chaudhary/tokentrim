interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateLimitEntry>();

// Gemini 2.5 Flash standard rates (USD per 1M tokens)
const INTAKE_INPUT_USD_PER_1M = 0.3;
const INTAKE_OUTPUT_USD_PER_1M = 2.5;
const DEFAULT_DAILY_BUDGET_USD = 5.0;

let currentUtcDay = new Date().toISOString().slice(0, 10);
let dailySpendUsd = 0;

function rolloverDayIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== currentUtcDay) {
    currentUtcDay = today;
    dailySpendUsd = 0;
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const entry = ipBuckets.get(key);

  if (!entry || now >= entry.resetAt) {
    ipBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    remaining: limit - entry.count,
    retryAfterSec: 0,
  };
}

export function getDailyBudgetUsd(): number {
  const configured = Number(process.env.DAILY_LLM_BUDGET_USD);
  return Number.isFinite(configured) && configured > 0
    ? Math.min(configured, DEFAULT_DAILY_BUDGET_USD)
    : DEFAULT_DAILY_BUDGET_USD;
}

export function canSpendLlmBudget(estimatedCostUsd = 0.005): boolean {
  rolloverDayIfNeeded();
  return dailySpendUsd + estimatedCostUsd <= getDailyBudgetUsd();
}

export function recordLlmSpend(
  inputTokens: number,
  outputTokens: number
): number {
  rolloverDayIfNeeded();
  const cost =
    (inputTokens / 1_000_000) * INTAKE_INPUT_USD_PER_1M +
    (outputTokens / 1_000_000) * INTAKE_OUTPUT_USD_PER_1M;
  dailySpendUsd += cost;
  return dailySpendUsd;
}

export function getDailySpendStatus() {
  rolloverDayIfNeeded();
  return {
    day: currentUtcDay,
    spentUsd: Number(dailySpendUsd.toFixed(6)),
    budgetUsd: getDailyBudgetUsd(),
  };
}

export function resetLimitsForTesting() {
  ipBuckets.clear();
  dailySpendUsd = 0;
  currentUtcDay = new Date().toISOString().slice(0, 10);
}