"use client";

import { useState } from "react";
import { Bell, CheckCircle2, Loader2, Mail, Sparkles } from "lucide-react";
import { OptimizationReport, WorkloadLine } from "@/lib/types";

interface LeadCaptureCardProps {
  report: OptimizationReport;
  lines: WorkloadLine[];
  stayOnCurrentProvider: boolean;
  existingShareUrl?: string | null;
  onReportCreated?: (publicUrl: string) => void;
}

const SPEND_BANDS = [
  { value: "", label: "Optional: Current monthly LLM spend" },
  { value: "under_500", label: "Under $500 / mo" },
  { value: "500_2k", label: "$500 – $2,000 / mo" },
  { value: "2k_10k", label: "$2,000 – $10,000 / mo" },
  { value: "10k_50k", label: "$10,000 – $50,000 / mo" },
  { value: "50k_plus", label: "$50,000+ / mo" },
];

export default function LeadCaptureCard({
  report,
  lines,
  stayOnCurrentProvider,
  existingShareUrl,
  onReportCreated,
}: LeadCaptureCardProps) {
  const defaultLeadType =
    report.recommendationBand === "high"
      ? "meterline_call"
      : report.recommendationBand === "already_efficient"
        ? "price_alert"
        : "report_save";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    publicUrl: string;
    emailSent: boolean;
    emailNote: string | null;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const existingReportId = existingShareUrl
      ? existingShareUrl.split("/report/")[1]
      : undefined;

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName: companyName || undefined,
          role: role || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
          leadType: defaultLeadType,
          existingReportId,
          stayOnCurrentProvider,
          lines,
        }),
      });

      const data = (await res.json()) as {
        saved?: boolean;
        publicUrl?: string;
        emailSent?: boolean;
        emailNote?: string | null;
        error?: string;
      };

      if (!res.ok || !data.saved || !data.publicUrl) {
        setError(data.error ?? "Could not save your details. Please try again.");
        return;
      }

      setResult({
        publicUrl: data.publicUrl,
        emailSent: Boolean(data.emailSent),
        emailNote: data.emailNote ?? null,
      });
      onReportCreated?.(data.publicUrl);
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const title =
    defaultLeadType === "meterline_call"
      ? "Save Your Report & Request a Meterline Routing Call"
      : defaultLeadType === "price_alert"
        ? "Get Notified When Provider Prices Drop"
        : "Email Yourself This Report & Shareable Link";

  const subtitle =
    defaultLeadType === "meterline_call"
      ? "We'll email your permanent audit link now and connect you with Meterline to lock in 20% committed-capacity savings behind one API key."
      : defaultLeadType === "price_alert"
        ? "We'll send your report link now and only email you when a cheaper model or price cut impacts your stack."
        : "Receive a permanent, PII-free link to share with your engineering team or CFO.";

  const buttonLabel =
    defaultLeadType === "meterline_call"
      ? "Email Report & Request Call"
      : defaultLeadType === "price_alert"
        ? "Notify Me on Price Drops"
        : "Send My Report Link";

  return (
    <div
      id="lead-capture-form"
      className="rounded-2xl border border-emerald-500/40 bg-slate-950/90 p-6"
    >
      <div className="mb-4 flex items-start gap-3">
        <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
          {defaultLeadType === "price_alert" ? (
            <Bell className="h-5 w-5" />
          ) : defaultLeadType === "meterline_call" ? (
            <Sparkles className="h-5 w-5" />
          ) : (
            <Mail className="h-5 w-5" />
          )}
        </div>
        <div>
          <h3 className="text-base font-bold text-white">{title}</h3>
          <p className="mt-1 text-xs text-slate-300">{subtitle}</p>
        </div>
      </div>

      {result ? (
        <div
          role="status"
          className="space-y-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"
        >
          <div className="flex items-center gap-2 font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {result.emailSent
              ? `Report sent to ${email}!`
              : "Details & report saved!"}
          </div>
          {result.emailNote && (
            <p className="text-xs text-amber-200">{result.emailNote}</p>
          )}
          <p className="text-xs text-slate-300">
            Shareable link (PII stripped):{" "}
            <a
              href={result.publicUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-emerald-300 underline"
            >
              {result.publicUrl}
            </a>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-email"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Work Email <span className="text-emerald-400">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Company / Project (Optional)
              </label>
              <input
                id="lead-company"
                type="text"
                maxLength={100}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Role (Optional)
              </label>
              <input
                id="lead-role"
                type="text"
                maxLength={80}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Founding Engineer"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Monthly LLM Spend (Optional)
              </label>
              <select
                id="lead-spend"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {SPEND_BANDS.map((band) => (
                  <option key={band.value} value={band.value}>
                    {band.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-400">
              Your email and company name are stored privately and never shown
              on public share links.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                buttonLabel
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}