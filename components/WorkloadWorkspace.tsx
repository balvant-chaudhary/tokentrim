"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Sparkles,
  Plus,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Calculator,
  Loader2,
} from "lucide-react";
import ResultsView from "./ResultsView";
import { PROVIDERS, getModelsByProvider } from "@/lib/pricing";
import { analyzeWorkload } from "@/lib/cost-engine";
import { MAX_INTAKE_CHARS } from "@/lib/intake-schema";
import {
  OptimizationReport,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";
import {
  DEFAULT_WORKLOAD_LINES,
  getServerWorkloadSnapshot,
  getWorkloadSnapshot,
  parseStoredLines,
  saveWorkloadLines,
  subscribeWorkloadStorage,
} from "@/lib/workload-storage";

const TASK_OPTIONS: { value: TaskType; label: string }[] = [
  { value: "chat", label: "Chat / Assistant" },
  { value: "classification", label: "Classification / Extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code", label: "Code Generation" },
  { value: "rag", label: "RAG / Q&A" },
  { value: "agentic", label: "Agentic / Multi-step" },
];

const QUALITY_OPTIONS: { value: QualityRequirement; label: string }[] = [
  { value: "frontier", label: "Must stay frontier" },
  { value: "good", label: "Good enough is fine" },
  { value: "cheapest", label: "Cheapest that works" },
];

const SAMPLE_DESCRIPTIONS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.",
  "Our SaaS runs 80k RAG document Q&A queries/month on Claude Opus with 4k input tokens (mostly shared context) plus 25k code generation calls on GPT-6.3 Astra.",
];

function createEmptyLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    label: `Workload Line ${index}`,
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 50_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good",
    repeatedPrefixShare: 0.3,
    batchableShare: 0,
    inferredFields: [],
  };
}

export default function WorkloadWorkspace() {
  const rawStored = useSyncExternalStore(
    subscribeWorkloadStorage,
    getWorkloadSnapshot,
    getServerWorkloadSnapshot
  );

  const lines = useMemo(() => parseStoredLines(rawStored), [rawStored]);

  const [description, setDescription] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [intakeNotice, setIntakeNotice] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const [report, setReport] = useState<OptimizationReport | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [stayOnCurrentProvider, setStayOnCurrentProvider] = useState(false);

  const updateLine = <K extends keyof WorkloadLine>(
    lineId: string,
    field: K,
    value: WorkloadLine[K]
  ) => {
    setShareUrl(null);
    setShareError(null);
    const next = lines.map((line) => {
      if (line.id !== lineId) return line;
      const updated: WorkloadLine = {
        ...line,
        [field]: value,
        inferredFields: (line.inferredFields ?? []).filter((f) => f !== field),
      };

      // When provider changes, auto-select that provider's first model
      if (field === "provider") {
        const providerModels = getModelsByProvider(value as ProviderId);
        if (providerModels.length > 0) {
          updated.modelId = providerModels[0].id;
        }
      }
      return updated;
    });
    saveWorkloadLines(next);
  };

  const addLine = () => {
    setShareUrl(null);
    setShareError(null);
    saveWorkloadLines([...lines, createEmptyLine(lines.length + 1)]);
  };

  const removeLine = (lineId: string) => {
    setShareUrl(null);
    setShareError(null);
    if (lines.length <= 1) return;
    saveWorkloadLines(lines.filter((l) => l.id !== lineId));
  };

  const resetForm = () => {
    saveWorkloadLines(DEFAULT_WORKLOAD_LINES);
    setReport(null);
    setIntakeNotice(null);
    setShareUrl(null);
    setShareError(null);
    setStayOnCurrentProvider(false);
  };

  const handleExtract = async () => {
    if (description.trim().length < 10) {
      setIntakeNotice({
        type: "error",
        message: "Describe your workload in at least 10 characters.",
      });
      return;
    }

    setIsExtracting(true);
    setIntakeNotice(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const data = (await res.json()) as {
        lines?: WorkloadLine[];
        error?: string;
      };

      if (!res.ok || !data.lines || data.lines.length === 0) {
        setIntakeNotice({
          type: "error",
          message:
            data.error ??
            "AI intake failed. You can still configure your workload manually below.",
        });
        return;
      }

      saveWorkloadLines(data.lines);
      setReport(null);
      setShareUrl(null);
      setShareError(null);
      setIntakeNotice({
        type: "success",
        message: `Extracted ${data.lines.length} workload line(s). Fields marked "Inferred" were estimated — review or edit them before calculating.`,
      });
    } catch {
      setIntakeNotice({
        type: "error",
        message:
          "Network error reaching AI intake. Please fill in the manual form below.",
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleCalculate = () => {
    const calculated = analyzeWorkload(lines, { stayOnCurrentProvider });
    setReport(calculated);
    setShareUrl(null);
    setShareError(null);
  };

  const handleCreateShareLink = async () => {
    setIsSharing(true);
    setShareError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines, stayOnCurrentProvider }),
      });
      const data = (await res.json()) as {
        publicUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.publicUrl) {
        setShareError(data.error ?? "Could not generate shareable link.");
        return;
      }
      setShareUrl(data.publicUrl);
    } catch {
      setShareError("Network error while creating shareable link.");
    } finally {
      setIsSharing(false);
    }
  };

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      {/* Header */}
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          TokenTrim by Meterline · Free LLM API Cost Audit
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Find out how much you are overpaying for LLM APIs.
        </h1>
        <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
          Describe your workload in plain English or enter your numbers below.
          Deterministic math across 6 providers — model downgrades, routing,
          prompt caching, and batch pricing without double-counting.
        </p>
      </header>

      {/* Feature 2: Plain-English AI Intake */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-semibold text-white">
              Describe Your Workload in Plain English
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            {description.length} / {MAX_INTAKE_CHARS}
          </span>
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={MAX_INTAKE_CHARS}
          rows={3}
          aria-label="Plain-English LLM workload description"
          placeholder='Example: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_DESCRIPTIONS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setDescription(sample)}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Try sample #{idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExtract}
            disabled={isExtracting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Parse into Form
              </>
            )}
          </button>
        </div>

        {intakeNotice && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
              intakeNotice.type === "error"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{intakeNotice.message}</span>
          </div>
        )}
      </section>

      {/* Feature 1: Multi-Line Workload Form */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">
            Workload Lines ({lines.length})
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Workload Line
            </button>
          </div>
        </div>

        {lines.map((line, index) => {
          const providerModels = getModelsByProvider(line.provider);

          return (
            <div
              key={line.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={line.label}
                  onChange={(e) => updateLine(line.id, "label", e.target.value)}
                  aria-label={`Workload line ${index + 1} name`}
                  className="w-full max-w-sm rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-medium text-white focus:border-emerald-500 focus:outline-none"
                />
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    aria-label={`Remove ${line.label}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Provider */}
                <div>
                  <label htmlFor={`${line.id}-provider`} className="mb-1 block text-xs font-medium text-slate-300">
                    Current Provider
                  </label>
                  <select
                    id={`${line.id}-provider`}
                    value={line.provider}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "provider",
                        e.target.value as ProviderId
                      )
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Model */}
                <div>
                  <label htmlFor={`${line.id}-model`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Current Model</span>
                    {isInferred(line, "modelId") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`${line.id}-model`}
                    value={line.modelId}
                    onChange={(e) =>
                      updateLine(line.id, "modelId", e.target.value)
                    }
                    className={`w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none ${
                      isInferred(line, "modelId")
                        ? "border-amber-500/60"
                        : "border-slate-700"
                    }`}
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Requests / month */}
                <div>
                  <label htmlFor={`${line.id}-requests`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Requests / Month</span>
                    {isInferred(line, "requestsPerMonth") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`${line.id}-requests`}
                    type="number"
                    min={1}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "requestsPerMonth",
                        Math.max(1, Number(e.target.value) || 0)
                      )
                    }
                    className={`w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none ${
                      isInferred(line, "requestsPerMonth")
                        ? "border-amber-500/60"
                        : "border-slate-700"
                    }`}
                  />
                </div>

                {/* Avg Input Tokens */}
                <div>
                  <label htmlFor={`${line.id}-input-tokens`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Avg Input Tokens / Req</span>
                    {isInferred(line, "avgInputTokens") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`${line.id}-input-tokens`}
                    type="number"
                    min={1}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "avgInputTokens",
                        Math.max(1, Number(e.target.value) || 0)
                      )
                    }
                    className={`w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none ${
                      isInferred(line, "avgInputTokens")
                        ? "border-amber-500/60"
                        : "border-slate-700"
                    }`}
                  />
                </div>

                {/* Avg Output Tokens */}
                <div>
                  <label htmlFor={`${line.id}-output-tokens`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Avg Output Tokens / Req</span>
                    {isInferred(line, "avgOutputTokens") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`${line.id}-output-tokens`}
                    type="number"
                    min={1}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "avgOutputTokens",
                        Math.max(1, Number(e.target.value) || 0)
                      )
                    }
                    className={`w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none ${
                      isInferred(line, "avgOutputTokens")
                        ? "border-amber-500/60"
                        : "border-slate-700"
                    }`}
                  />
                </div>

                {/* Task Type */}
                <div>
                  <label htmlFor={`${line.id}-task-type`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Task Type</span>
                    {isInferred(line, "taskType") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`${line.id}-task-type`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(line.id, "taskType", e.target.value as TaskType)
                    }
                    className={`w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none ${
                      isInferred(line, "taskType")
                        ? "border-amber-500/60"
                        : "border-slate-700"
                    }`}
                  >
                    {TASK_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quality Requirement */}
                <div>
                  <label htmlFor={`${line.id}-quality`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>Quality Requirement</span>
                    {isInferred(line, "qualityRequirement") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <select
                    id={`${line.id}-quality`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "qualityRequirement",
                        e.target.value as QualityRequirement
                      )
                    }
                    className={`w-full rounded-lg border bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none ${
                      isInferred(line, "qualityRequirement")
                        ? "border-amber-500/60"
                        : "border-slate-700"
                    }`}
                  >
                    {QUALITY_OPTIONS.map((q) => (
                      <option key={q.value} value={q.value}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Repeated Prefix Share (Prompt Caching) */}
                <div>
                  <label htmlFor={`${line.id}-caching`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>
                      Repeated Prefix (Caching):{" "}
                      <strong className="text-white">
                        {Math.round(line.repeatedPrefixShare * 100)}%
                      </strong>
                    </span>
                    {isInferred(line, "repeatedPrefixShare") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`${line.id}-caching`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(line.repeatedPrefixShare * 100)}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "repeatedPrefixShare",
                        Number(e.target.value) / 100
                      )
                    }
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>

                {/* Batchable Share (24h Async) */}
                <div>
                  <label htmlFor={`${line.id}-batch`} className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>
                      Can Wait 24h (Batch):{" "}
                      <strong className="text-white">
                        {Math.round(line.batchableShare * 100)}%
                      </strong>
                    </span>
                    {isInferred(line, "batchableShare") && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Inferred
                      </span>
                    )}
                  </label>
                  <input
                    id={`${line.id}-batch`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(line.batchableShare * 100)}
                    onChange={(e) =>
                      updateLine(
                        line.id,
                        "batchableShare",
                        Number(e.target.value) / 100
                      )
                    }
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={stayOnCurrentProvider}
              onChange={(e) => {
                const checked = e.target.checked;
                setStayOnCurrentProvider(checked);
                setShareUrl(null);
                setShareError(null);
                if (report) {
                  setReport(
                    analyzeWorkload(lines, { stayOnCurrentProvider: checked })
                  );
                }
              }}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-emerald-500"
            />
            <span>
              Stay on current provider only{" "}
              <span className="text-xs text-slate-400">
                (same-vendor drop-in downgrades only)
              </span>
            </span>
          </label>

          <button
            type="button"
            onClick={handleCalculate}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg transition hover:bg-slate-200"
          >
            <Calculator className="h-4 w-4" />
            Calculate My LLM Savings
          </button>
        </div>
      </section>

      {/* Full Results Dashboard + Lever Chart + Shareable Link */}
      {report && (
        <ResultsView
          report={report}
          lines={lines}
          stayOnCurrentProvider={stayOnCurrentProvider}
          shareUrl={shareUrl}
          isSharing={isSharing}
          shareError={shareError}
          onCreateShareLink={handleCreateShareLink}
          onShareUrlReady={setShareUrl}
        />
      )}
    </div>
  );
}