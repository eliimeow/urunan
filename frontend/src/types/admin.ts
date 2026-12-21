import type { Campaign } from "./campaign";
import type { Tier } from "./tier";
import type { AppealAttachment, AppealStatus, SuspensionTag, User } from "./user";

/** Pengguna di daftar admin, lengkap dengan jumlah aktivitasnya. */
export interface AdminUser extends Omit<User, "student_profile"> {
  created_at: string;
  /** Suspend yang sedang berlaku; null bila akun aktif. */
  active_suspension?: {
    id: number;
    tag: SuspensionTag;
    reason: string;
    is_permanent: boolean;
    created_at: string;
    admin?: { id: number; name: string } | null;
  } | null;
  campaigns_count: number;
  donations_count: number;
  /** Hanya donasi lunas. */
  total_donated: number;
  tier: Tier;
}

export interface UserInput {
  name: string;
  email: string;
  phone: string;
  role: User["role"];
  /** Wajib saat membuat; kosong saat mengubah berarti password tidak diganti. */
  password: string;
}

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
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string; role: string } | null;
}

/** Pilihan filter audit log, diambil dari log yang ada. */
export interface AuditLogFilterOptions {
  actions: string[];
  types: string[];
  users: { id: number; name: string; email: string }[];
}

export interface AdminStats {
  pending_students: number;
  pending_campaigns: number;
  active_campaigns: number;
  pending_disbursements: number;
  open_reports: number;
  /** Banding suspend akun. */
  pending_appeals: number;
  pending_campaign_appeals: number;
  total_donations_paid: number;
}

/** Kampanye dengan semua data yang dibutuhkan admin untuk meninjau. */
export interface AdminCampaignDetail extends Omit<Campaign, "user"> {
  reviewed_at: string | null;
  reviewer?: { id: number; name: string } | null;
  user?: NonNullable<Campaign["user"]> & { phone?: string | null };
}

export interface AdminAppeal {
  id: number;
  message: string;
  attachments: AppealAttachment[];
  status: AppealStatus;
  admin_response: string | null;
  reviewed_at: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string; role: User["role"] };
  suspension?: {
    tag: SuspensionTag;
    reason: string;
    is_permanent: boolean;
    created_at: string;
    admin?: { id: number; name: string } | null;
    /** Hanya terisi untuk banding suspend kampanye. */
    campaign?: Pick<Campaign, "id" | "title" | "slug" | "status">;
  };
  reviewer?: { id: number; name: string } | null;
}
