
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getPublicReportById } from "@/lib/supabase";

function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString()}`;
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const record = id ? await getPublicReportById(id) : null;

  const currentMonthly = record?.report_data.totals.currentMonthly ?? 0;
  const optimizedMonthly = record?.report_data.totals.optimizedMonthly ?? 0;
  const annualSavings = record?.report_data.totals.annualSavings ?? 0;
  const lineCount = record?.report_data.lines.length ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#020617",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.45)",
              color: "#6ee7b7",
              borderRadius: "999px",
              padding: "10px 22px",
              fontSize: "22px",
              fontWeight: 600,
            }}
          >
            TokenTrim by Meterline · LLM Cost Audit
          </div>

          {record && (
            <div style={{ display: "flex", color: "#94a3b8", fontSize: "22px" }}>
              {lineCount} workload line{lineCount === 1 ? "" : "s"} audited
            </div>
          )}
        </div>

        {/* Main Headline */}
        {record ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", color: "#94a3b8", fontSize: "28px" }}>
              Potential Annual LLM API Savings
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "96px",
                fontWeight: 800,
                color: "#34d399",
                lineHeight: 1,
              }}
            >
              {formatUsd(annualSavings)}/yr
            </div>

            <div
              style={{
                display: "flex",
                gap: "32px",
                marginTop: "12px",
                fontSize: "28px",
                color: "#cbd5e1",
              }}
            >
              <div style={{ display: "flex" }}>
                Current: {formatUsd(currentMonthly)}/mo
              </div>

              <div style={{ display: "flex", color: "#10b981" }}>→</div>

              <div style={{ display: "flex", color: "#6ee7b7", fontWeight: 700 }}>
                Optimized: {formatUsd(optimizedMonthly)}/mo
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                display: "flex",
                fontSize: "64px",
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.1,
              }}
            >
              Stop overpaying for frontier LLM APIs.
            </div>

            <div style={{ display: "flex", fontSize: "28px", color: "#94a3b8" }}>
              Deterministic audit across 6 providers: downgrades, routing,
              caching &amp; batch pricing.
            </div>
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #1e293b",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#64748b",
          }}
        >
          <div style={{ display: "flex" }}>
            Deterministic Math · Zero Double-Counting
          </div>

          <div style={{ display: "flex", color: "#94a3b8" }}>
            tokentrim · Powered by Meterline
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
