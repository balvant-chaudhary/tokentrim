import { WorkloadLine } from "./types";

const STORAGE_KEY = "tokentrim:workload:v1";

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "default-1",
    label: "Customer Support Chatbot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_500,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good",
    repeatedPrefixShare: 0.7,
    batchableShare: 0,
    inferredFields: [],
  },
];

const DEFAULT_JSON = JSON.stringify(DEFAULT_WORKLOAD_LINES);
const listeners = new Set<() => void>();

export function subscribeWorkloadStorage(callback: () => void): () => void {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getWorkloadSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_JSON;
  } catch {
    return DEFAULT_JSON;
  }
}

export function getServerWorkloadSnapshot(): string {
  return DEFAULT_JSON;
}

export function saveWorkloadLines(lines: WorkloadLine[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Ignore storage quota errors in private browsing
  }
  listeners.forEach((listener) => listener());
}

export function parseStoredLines(raw: string): WorkloadLine[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as WorkloadLine[];
    }
  } catch {
    // Fall back to default
  }
  return DEFAULT_WORKLOAD_LINES;
}