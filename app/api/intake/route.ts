import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  IntakeRequestSchema,
  validateIntakeOutput,
} from "@/lib/intake-schema";
import {
  INTAKE_RESPONSE_JSON_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
} from "@/lib/intake-prompt";
import {
  canSpendLlmBudget,
  checkRateLimit,
  recordLlmSpend,
} from "@/lib/rate-limit";

const INTAKE_MODEL = "gemini-3.5-flash-lite";
const INTAKE_TIMEOUT_MS = 12_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") ?? "local";
}

export async function POST(req: NextRequest) {
  try {
    // 1. Per-IP Rate Limiting
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(
      `intake:${ip}`,
      RATE_LIMIT_MAX_REQUESTS,
      RATE_LIMIT_WINDOW_MS
    );

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached. Try again in ${Math.ceil(rateCheck.retryAfterSec / 60)} min, or enter your workload manually below.`,
          fallbackToManual: true,
        },
        { status: 429 }
      );
    }

    // 2. Hard $5/day LLM Budget Cap
    if (!canSpendLlmBudget()) {
      return NextResponse.json(
        {
          error:
            "Daily AI intake budget cap ($5/day) has been reached. Use the manual form below — cost calculations remain 100% available.",
          fallbackToManual: true,
        },
        { status: 429 }
      );
    }

    // 3. Validate Request Input
    const body: unknown = await req.json().catch(() => null);
    const parsedReq = IntakeRequestSchema.safeParse(body);
    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error: parsedReq.error.issues[0]?.message ?? "Invalid description.",
          fallbackToManual: false,
        },
        { status: 400 }
      );
    }

    // 4. Graceful Fallback When AI Key Is Disabled/Missing
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "AI intake is currently offline. Please fill in your workload manually below.",
          fallbackToManual: true,
        },
        { status: 503 }
      );
    }

    // 5. Call Gemini With Structured JSON Output & 12s Timeout
    const ai = new GoogleGenAI({ apiKey });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("INTAKE_TIMEOUT")), INTAKE_TIMEOUT_MS)
    );

    const response = await Promise.race([
      ai.models.generateContent({
        model: INTAKE_MODEL,
        contents: parsedReq.data.description,
        config: {
          systemInstruction: INTAKE_SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseJsonSchema: INTAKE_RESPONSE_JSON_SCHEMA,
          maxOutputTokens: 1500,
        },
      }),
      timeoutPromise,
    ]);

    // 6. Track Actual Spend Against $5/Day Ceiling
    const inputTokens = response.usageMetadata?.promptTokenCount ?? 1000;
    const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 400;
    recordLlmSpend(inputTokens, outputTokens);

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "AI returned an empty response. Please enter your workload manually below.",
          fallbackToManual: true,
        },
        { status: 502 }
      );
    }

    // 7. Parse & Validate Against Zod Schema
    let rawJson: unknown;
    try {
      const cleaned = rawText.replace(/```json\n?|\n?```/g, "").trim();
      rawJson = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        {
          error:
            "AI returned malformed JSON. Falling back to the manual form below.",
          fallbackToManual: true,
        },
        { status: 502 }
      );
    }

    const validated = validateIntakeOutput(rawJson);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: `Extracted fields failed validation (${validated.error}). Please edit manually below.`,
          fallbackToManual: true,
        },
        { status: 502 }
      );
    }

    const linesWithIds = validated.data.lines.map((line) => ({
      id: crypto.randomUUID(),
      ...line,
    }));

    return NextResponse.json({ lines: linesWithIds });
  } catch (error) {
    console.error("[/api/intake] Gemini error:", error);
    const isTimeout =
      error instanceof Error && error.message === "INTAKE_TIMEOUT";
    return NextResponse.json(
      {
        error: isTimeout
          ? "AI intake timed out after 12 seconds. Please use the manual form below."
          : "AI intake encountered an error. You can still configure your workload manually below.",
        fallbackToManual: true,
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}