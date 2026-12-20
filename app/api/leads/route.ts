import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeWorkload } from "@/lib/cost-engine";
import { sendReportEmail } from "@/lib/email";
import { ExtractedLineSchema } from "@/lib/intake-schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase";
import { WorkloadLine } from "@/lib/types";

const LeadLineSchema = ExtractedLineSchema.extend({
  id: z.string().min(1).max(80).optional(),
  inferredFields: z.array(z.string()).optional(),
});

const LeadRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email address."),
  companyName: z.string().trim().max(100).optional(),
  role: z.string().trim().max(80).optional(),
  monthlySpendBand: z
    .enum(["under_500", "500_2k", "2k_10k", "10k_50k", "50k_plus"])
    .optional(),
  leadType: z.enum(["report_save", "meterline_call", "price_alert"]),
  existingReportId: z.string().trim().max(64).optional(),
  stayOnCurrentProvider: z.boolean().optional(),
  lines: z.array(LeadLineSchema).min(1).max(10),
});

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`leads:${ip}`, 10, 60 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many submissions recently. Please try again later." },
        { status: 429 }
      );
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = LeadRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please check your form details.",
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured yet." },
        { status: 503 }
      );
    }

    const normalizedLines: WorkloadLine[] = parsed.data.lines.map(
      (line, index) => ({
        id: line.id ?? `line-${index + 1}`,
        label: line.label,
        provider: line.provider,
        modelId: line.modelId,
        requestsPerMonth: line.requestsPerMonth,
        avgInputTokens: line.avgInputTokens,
        avgOutputTokens: line.avgOutputTokens,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        repeatedPrefixShare: line.repeatedPrefixShare,
        batchableShare: line.batchableShare,
      })
    );

    const report = analyzeWorkload(normalizedLines, {
      stayOnCurrentProvider: parsed.data.stayOnCurrentProvider ?? false,
    });

    // Ensure a public report exists so the user receives a real permanent URL
    let reportId =
      parsed.data.existingReportId &&
      /^[a-f0-9-]{8,64}$/i.test(parsed.data.existingReportId)
        ? parsed.data.existingReportId
        : null;

    if (!reportId) {
      reportId = randomBytes(8).toString("hex");
      const { error: reportErr } = await supabase.from("reports").insert({
        id: reportId,
        workload_lines: normalizedLines,
        report_data: report,
      });
      if (reportErr) {
        console.error("[/api/leads] Failed to auto-create report:", reportErr);
        return NextResponse.json(
          { error: "Could not save report before recording lead." },
          { status: 500 }
        );
      }
    }

    // Store private lead details strictly in public.leads (never exposed on /report/[id])
    const { error: leadErr } = await supabase.from("leads").insert({
      report_id: reportId,
      email: parsed.data.email,
      company_name: parsed.data.companyName || null,
      role: parsed.data.role || null,
      monthly_spend_band: parsed.data.monthlySpendBand || null,
      lead_type: parsed.data.leadType,
    });

    if (leadErr) {
      console.error("[/api/leads] Supabase lead insert error:", leadErr);
      return NextResponse.json(
        { error: "Could not save your details right now." },
        { status: 500 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
      req.nextUrl.origin;
    const publicUrl = `${baseUrl}/report/${reportId}`;

    const emailResult = await sendReportEmail({
      to: parsed.data.email,
      companyName: parsed.data.companyName,
      leadType: parsed.data.leadType,
      reportUrl: publicUrl,
      report,
    });

    return NextResponse.json({
      saved: true,
      reportId,
      publicUrl,
      emailSent: emailResult.sent,
      emailNote: emailResult.note ?? null,
    });
  } catch (err) {
    console.error("[/api/leads] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unexpected error while submitting lead." },
      { status: 500 }
    );
  }
}