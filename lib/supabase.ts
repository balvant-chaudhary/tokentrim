import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { OptimizationReport, WorkloadLine } from "./types";

export interface PublicReportRecord {
  id: string;
  created_at: string;
  workload_lines: WorkloadLine[];
  report_data: OptimizationReport;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function getPublicReportById(
  id: string
): Promise<PublicReportRecord | null> {
  if (!/^[a-f0-9-]{8,64}$/i.test(id)) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("reports")
    .select("id, created_at, workload_lines, report_data")
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }

  return data as PublicReportRecord;
}