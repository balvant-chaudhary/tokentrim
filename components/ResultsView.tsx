"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Share2,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import LeverChart from "./LeverChart";
import LeadCaptureCard from "./LeadCaptureCard";
import { OptimizationReport, QualityTier, WorkloadLine } from "@/lib/types";

interface ResultsViewProps {
  report: OptimizationReport;
  lines: WorkloadLine[];
  isPublicView?: boolean;
  stayOnCurrentProvider?: boolean;
  shareUrl?: string | null;
  isSharing?: boolean;
  shareError?: string | null;
  onCreateShareLink?: () => void;
  onShareUrlReady?: (url: string) => void;
}

function formatMoney(value: number): string {
  return `$${value.toLocaleString(undefined, {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function tierBadge(tier: QualityTier) {
  if (tier === 3) {
    return (
      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
        Tier 3 · Frontier
      </span>
    );
  }
  if (tier === 2) {
    return (
      <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
        Tier 2 · Mid
      </span>
    );
  }
  return (
    <span className="rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
      Tier 1 · Economy
    </span>
  );
}

export default function ResultsView({
  report,
  lines,
  isPublicView = false,
  stayOnCurrentProvider = false,
  shareUrl,
  isSharing = false,
  shareError,
  onCreateShareLink,
  onShareUrlReady,
}: ResultsViewProps) {
  const [copied, setCopied] = useState(false);

  const savingsPct =
    report.totals.currentMonthly > 0
      ? Math.round(
          (report.totals.monthlySavings / report.totals.currentMonthly) * 100
        )
      : 0;

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      aria-label="LLM Cost Optimization Report"
      className="space-y-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8"
    >
      {/* Top Bar: Report Heading + Share Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <TrendingDown className="h-4 w-4" />
            Deterministic Audit Report · {report.lines.length} Workload Line
            {report.lines.length === 1 ? "" : "s"}
          </div>
          <h2 className="mt-1 text-2xl font-bold text-white">
            Your LLM Cost Optimization Breakdown
          </h2>
        </div>

        {!isPublicView && onCreateShareLink && (
          <div className="flex flex-wrap items-center gap-2">
            {!shareUrl ? (
              <button
                type="button"
                onClick={onCreateShareLink}
                disabled={isSharing}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60"
              >
                {isSharing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Link...
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" />
                    Create Shareable URL
                  </>
                )}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/40 bg-slate-950 px-3 py-1.5">
                <span className="max-w-[220px] truncate text-xs text-emerald-300 sm:max-w-xs">
                  {shareUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Open
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {shareError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
        >
          {shareError}
        </div>
      )}

      {/* Headline Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">
            {formatMoney(report.totals.currentMonthly)}
            <span className="text-sm font-normal text-slate-400">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {formatMoney(report.totals.currentMonthly * 12)}/year at list prices
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-slate-950 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-400">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-400">
            {formatMoney(report.totals.optimizedMonthly)}
            <span className="text-sm font-normal text-emerald-300/70">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            With Meterline 20% committed:{" "}
            <strong className="text-teal-300">
              {formatMoney(report.totals.afterMeterlineMonthly)}/mo
            </strong>
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 to-slate-950 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-300">
            Potential Annual Savings
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-300">
            {formatMoney(report.totals.annualSavings)}
            <span className="text-sm font-normal text-emerald-200/80">/yr</span>
          </p>
          <p className="mt-1 text-xs text-emerald-200/80">
            {savingsPct}% reduction ({formatMoney(report.totals.monthlySavings)}
            /mo) · up to{" "}
            <strong>
              {formatMoney(report.totals.annualSavingsWithMeterline)}/yr
            </strong>{" "}
            with Meterline
          </p>
        </div>
      </div>

      {/* Smart Conditional CTA Banner */}
      {report.recommendationBand === "high" && (
        <div className="rounded-2xl border border-emerald-400/50 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-teal-950/70 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                High-Impact Savings Detected (&gt;$1,000/mo)
              </div>
              <h3 className="text-lg font-bold text-white">
                Skip multi-provider rewrites — capture{" "}
                {formatMoney(report.totals.monthlySavingsWithMeterline)}/mo with
                Meterline
              </h3>
              <p className="max-w-2xl text-sm text-slate-300">
                Meterline&apos;s routing gateway handles model switching
                automatically behind one API key and adds a flat{" "}
                <strong>20% committed-capacity discount</strong> (an extra{" "}
                {formatMoney(report.totals.byLever.meterlineCommitted)}/mo off
                your optimized bill).
              </p>
            </div>
            <div className="shrink-0">
              {isPublicView ? (
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Run Your Own Audit
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <a
                  href="#lead-capture-form"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Save &amp; Book Meterline Call
                  <ArrowRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {report.recommendationBand === "already_efficient" && (
        <div className="rounded-2xl border border-slate-700 bg-slate-950/90 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400">
                <CheckCircle2 className="h-4 w-4" />
                Already Lean Stack (&lt;$50/mo potential savings)
              </div>
              <h3 className="text-lg font-bold text-white">
                Good news — you are not meaningfully overpaying right now.
              </h3>
              <p className="max-w-2xl text-sm text-slate-300">
                We won&apos;t invent fake savings. Your models and volume are
                already cost-efficient. Want us to email you when providers cut
                prices or launch cheaper models for your stack?
              </p>
            </div>
            {!isPublicView && (
              <div className="shrink-0">
                <a
                  href="#lead-capture-form"
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                >
                  <Bell className="h-4 w-4" />
                  Notify me when prices drop
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Savings Breakdown Chart */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Monthly Savings by Optimization Lever
            </h3>
            <p className="text-xs text-slate-400">
              Strict sequential waterfall (no double-counting): Downgrade →
              Routing (30% general / 20% code &amp; agentic) → Prompt Caching →
              Batch API → Meterline 20% Committed.
            </p>
          </div>
        </div>
        <LeverChart byLever={report.totals.byLever} />
      </div>

      {/* Per-Line Breakdown + Top 3 Options */}
      <div className="space-y-5">
        <h3 className="text-base font-semibold text-white">
          Per-Workload Line Breakdown &amp; Top 3 Model Options
        </h3>

        {report.lines.map((item, idx) => {
          const sourceLine = lines[idx];
          return (
            <div
              key={item.lineId}
              className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="text-base font-semibold text-white">
                    {item.label}
                  </h4>
                  {sourceLine && (
                    <p className="mt-0.5 text-xs text-slate-400">
                      {sourceLine.requestsPerMonth.toLocaleString()} req/mo ·{" "}
                      {sourceLine.avgInputTokens.toLocaleString()} in /{" "}
                      {sourceLine.avgOutputTokens.toLocaleString()} out tokens ·{" "}
                      {Math.round(sourceLine.repeatedPrefixShare * 100)}% cached
                      prefix · {Math.round(sourceLine.batchableShare * 100)}%
                      batchable
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300">
                    {item.currentModelName}:{" "}
                    <strong>{formatMoney(item.currentMonthlyCost)}/mo</strong>
                  </span>
                  <ArrowRight className="h-4 w-4 text-emerald-400" />
                  <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                    {item.recommendedModelName}:{" "}
                    <strong>{formatMoney(item.optimizedMonthlyCost)}/mo</strong>
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-300">{item.reason}</p>

              {/* Lever Mini-Pills */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-slate-900 px-2.5 py-1 text-slate-300">
                  Downgrade:{" "}
                  <strong className="text-emerald-300">
                    {formatMoney(item.savings.downgrade)}
                  </strong>
                </span>
                <span className="rounded-md bg-slate-900 px-2.5 py-1 text-slate-300">
                  Routing:{" "}
                  <strong className="text-sky-300">
                    {formatMoney(item.savings.routing)}
                  </strong>
                </span>
                <span className="rounded-md bg-slate-900 px-2.5 py-1 text-slate-300">
                  Caching:{" "}
                  <strong className="text-violet-300">
                    {formatMoney(item.savings.caching)}
                  </strong>
                </span>
                <span className="rounded-md bg-slate-900 px-2.5 py-1 text-slate-300">
                  Batch:{" "}
                  <strong className="text-amber-300">
                    {formatMoney(item.savings.batch)}
                  </strong>
                </span>
                <span className="rounded-md bg-slate-900 px-2.5 py-1 text-slate-300">
                  Meterline 20%:{" "}
                  <strong className="text-teal-300">
                    +{formatMoney(item.savings.meterlineCommitted)}
                  </strong>
                </span>
              </div>

              {/* Top 3 Eligible Models Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-400">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">
                        Top Model Option
                      </th>
                      <th className="px-3.5 py-2.5 font-medium">
                        Raw Monthly Cost
                      </th>
                      <th className="px-3.5 py-2.5 font-medium">
                        Quality Tier
                      </th>
                      <th className="px-3.5 py-2.5 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-200">
                    {item.topOptions.map((opt, optIdx) => (
                      <tr
                        key={opt.modelId}
                        className={optIdx === 0 ? "bg-emerald-500/5" : ""}
                      >
                        <td className="px-3.5 py-2.5 font-medium text-white">
                          {opt.modelName}{" "}
                          <span className="font-normal text-slate-400">
                            ({opt.providerName})
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold text-emerald-300">
                          {formatMoney(opt.monthlyCost)}/mo
                        </td>
                        <td className="px-3.5 py-2.5">
                          {tierBadge(opt.qualityTier)}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-400">
                          {opt.tradeoff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* Realism & Eval Caveat */}
      <p className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
        <strong className="text-slate-200">Methodology note:</strong> Savings
        represent upper-bound estimates from verified December 2026 provider
        pricing and task-level quality tiers. Always benchmark a candidate model
        on your own 50–100 golden eval prompts before switching production
        traffic.
      </p>

      {/* Feature 5: Lead Capture + Transactional Email */}
      {!isPublicView && (
        <LeadCaptureCard
          report={report}
          lines={lines}
          stayOnCurrentProvider={stayOnCurrentProvider}
          existingShareUrl={shareUrl}
          onReportCreated={onShareUrlReady}
        />
      )}
    </section>
  );
}