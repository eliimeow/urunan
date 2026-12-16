import type { Campaign } from "./campaign";

export interface ReportItem {
  id: number;
  campaign_id: number;
  reporter_name: string | null;
  reporter_email: string | null;
  reason: "fraud" | "false_info" | "inappropriate" | "duplicate" | "other";
  detail: string | null;
  status: "open" | "investigating" | "resolved" | "dismissed";
  created_at: string;
  campaign?: Pick<Campaign, "id" | "title" | "slug" | "status">;
}

export interface AuditLogItem {
  id: number;
  action: string;
  auditable_type: string;
  auditable_id: number;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  created_at: string;
  user?: { id: number; name: string; email: string; role: string } | null;
}

export interface AdminStats {
  pending_students: number;
  pending_campaigns: number;
  active_campaigns: number;
  pending_disbursements: number;
  open_reports: number;
  total_donations_paid: number;
}
