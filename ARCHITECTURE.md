# System Architecture — TokenTrim by Meterline

## 1. High-Level Overview

TokenTrim is a full-stack Next.js 16 (App Router) web application deployed on Vercel, backed by Supabase Postgres for report/lead persistence, Google Gemini for optional plain-English intake parsing, and Resend for transactional report emails.

```text
Browser (React 19 Client Components + localStorage draft sync)
  │
  ├── Local Deterministic Preview ──► lib/cost-engine.ts (pure TS, 0 network latency)
  │
  ├── POST /api/intake ─────────────► Zod + IP Rate Limit + Daily Budget Cap ──► Gemini API
  │                                   (returns structured WorkloadLine[] + inferredFields)
  │
  ├── POST /api/reports ────────────► Zod + Server Recompute ──► Supabase public.reports
  │                                   (returns anonymous 16-char hex report ID & URL)
  │
  ├── POST /api/leads ──────────────► Zod + Auto-Create Report ──► Supabase public.leads
  │                                   └──────────────────────────► Resend Transactional Email
  │
  ├── GET /report/[id] ─────────────► Server Component (<Suspense>) ──► Supabase public.reports
  │                                   (renders PII-free ResultsView + dynamic OG metadata)
  │
  └── GET /api/og?id=[id] ──────────► next/og ImageResponse (Node.js runtime) ──► 1200×630 PNG