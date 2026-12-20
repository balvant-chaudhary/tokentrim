import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeWorkload } from "@/lib/cost-engine";
import { ExtractedLineSchema } from "@/lib/intake-schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase";
import { WorkloadLine } from "@/lib/types";

const SaveReportLineSchema = ExtractedLineSchema.extend({
  id: z.string().min(1).max(80).optional(),
  inferredFields: z.array(z.string()).optional(),
});

const SaveReportRequestSchema = z.object({
  lines: z.array(SaveReportLineSchema).min(1).max(10),
  stayOnCurrentProvider: z.boolean().optional(),
});

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`reports:${ip}`, 20, 60 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many reports created recently. Please try again later." },
        { status: 429 }
      );
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = SaveReportRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid workload configuration.",
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Database is not configured yet. Add Supabase keys to .env.local to generate shareable links.",
        },
        { status: 503 }
      );
    }

    // Strip inferredFields & recompute deterministically on the server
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
    const id = randomBytes(8).toString("hex");

    const { error } = await supabase.from("reports").insert({
      id,
      workload_lines: normalizedLines,
      report_data: report,
    });

    if (error) {
      console.error("[/api/reports] Supabase insert error:", error);
      return NextResponse.json(
        { error: "Failed to save report to database." },
        { status: 500 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
      req.nextUrl.origin;

    return NextResponse.json({
      id,
      publicUrl: `${baseUrl}/report/${id}`,
    });
  } catch (err) {
    console.error("[/api/reports] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unexpected error while saving report." },
      { status: 500 }
    );
  }
}