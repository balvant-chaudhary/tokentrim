import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ResultsView from "@/components/ResultsView";
import { getPublicReportById } from "@/lib/supabase";

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return {
      title: "Report Not Found — TokenTrim",
    };
  }

  const annual = Math.round(
    record.report_data.totals.annualSavings
  ).toLocaleString();
  const current = Math.round(
    record.report_data.totals.currentMonthly
  ).toLocaleString();
  const optimized = Math.round(
    record.report_data.totals.optimizedMonthly
  ).toLocaleString();

  const title = `Save $${annual}/yr on LLM APIs — TokenTrim Audit`;
  const description = `Cut monthly LLM API spend from $${current}/mo to $${optimized}/mo across ${record.report_data.lines.length} workload line(s) using deterministic model downgrades, routing, caching, and batch pricing.`;
  const ogImageUrl = `/api/og?id=${encodeURIComponent(id)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function ReportContent({ params }: ReportPageProps) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Run your own free LLM cost audit
        </Link>
        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-400">
          Public Shareable Report · Personal &amp; company info stripped
        </span>
      </div>

      <ResultsView
        report={record.report_data}
        lines={record.workload_lines}
        isPublicView
      />
    </div>
  );
}

export default function PublicReportPage({ params }: ReportPageProps) {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-400">
            Loading optimization report...
          </div>
        }
      >
        <ReportContent params={params} />
      </Suspense>
    </main>
  );
}