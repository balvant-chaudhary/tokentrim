import { Resend } from "resend";
import { OptimizationReport } from "./types";

interface SendReportEmailParams {
  to: string;
  companyName?: string;
  leadType: "report_save" | "meterline_call" | "price_alert";
  reportUrl: string;
  report: OptimizationReport;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMoney(val: number): string {
  return `$${Math.round(val).toLocaleString()}`;
}

export async function sendReportEmail({
  to,
  companyName,
  leadType,
  reportUrl,
  report,
}: SendReportEmailParams): Promise<{ sent: boolean; note?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      note: "Email service not configured; saved to database.",
    };
  }

  const from =
    process.env.EMAIL_FROM?.trim() || "TokenTrim <onboarding@resend.dev>";

  const annual = formatMoney(report.totals.annualSavings);
  const current = formatMoney(report.totals.currentMonthly);
  const optimized = formatMoney(report.totals.optimizedMonthly);
  const safeCompany = companyName ? escapeHtml(companyName) : null;

  const subject =
    leadType === "price_alert"
      ? "TokenTrim Price-Drop Alert Confirmed + Your Audit Link"
      : leadType === "meterline_call"
        ? `Your TokenTrim Audit (${annual}/yr potential savings) + Meterline Next Steps`
        : `Your TokenTrim LLM Cost Audit — Save up to ${annual}/yr`;

  const introText =
    leadType === "price_alert"
      ? "Your workload is already lean. We've subscribed you to provider price-drop alerts and saved a copy of your audit below."
      : leadType === "meterline_call"
        ? "We received your request to explore Meterline committed-capacity routing (20% off post-optimization spend). Here is your permanent shareable audit link to share with your team:"
        : "Here is your saved TokenTrim deterministic LLM cost audit link:";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 32px; border-radius: 16px;">
      <p style="color: #34d399; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 8px;">
        TokenTrim by Meterline
      </p>
      <h1 style="font-size: 24px; margin: 0 0 12px; color: #ffffff;">
        ${safeCompany ? `${safeCompany}: ` : ""}LLM Cost Optimization Report
      </h1>
      <p style="color: #cbd5e1; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">
        ${introText}
      </p>

      <div style="background: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
        <p style="margin: 0 0 8px; font-size: 13px; color: #94a3b8;">Current Monthly Spend: <strong style="color: #ffffff;">${current}/mo</strong></p>
        <p style="margin: 0 0 8px; font-size: 13px; color: #94a3b8;">Optimized Monthly Spend: <strong style="color: #34d399;">${optimized}/mo</strong></p>
        <p style="margin: 0; font-size: 15px; color: #cbd5e1;">Estimated Annual Savings: <strong style="color: #6ee7b7;">${annual}/yr</strong></p>
      </div>

      <a href="${escapeHtml(reportUrl)}" style="display: inline-block; background: #10b981; color: #020617; font-weight: 700; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-size: 14px;">
        Open Your Shareable Report →
      </a>

      <p style="color: #64748b; font-size: 12px; margin-top: 28px; border-top: 1px solid #1e293b; padding-top: 16px;">
        Public report URLs strip all personal and company details. Estimates represent upper-bound savings based on published provider pricing and benchmark tiers.
      </p>
    </div>
  `;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error("[lib/email] Resend send error:", error);
      return {
        sent: false,
        note: "Lead saved! Email skipped by Resend sandbox domain (verify a custom domain for external recipients).",
      };
    }

    return { sent: true };
  } catch (err) {
    console.error("[lib/email] Unexpected Resend error:", err);
    return {
      sent: false,
      note: "Lead saved, but email delivery failed transiently.",
    };
  }
}