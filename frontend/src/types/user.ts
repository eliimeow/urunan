type UserRole = "donor" | "student" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  /** false: akun dibuat lewat Google dan belum pernah membuat password. */
  has_password: boolean;
  avatar: string | null;
  /** Nama disamarkan di semua donasi, termasuk yang sudah lewat. */
  hide_name: boolean;
  hide_from_leaderboard: boolean;
  /** Hanya berlaku di tampilan publik. */
  hide_tier: boolean;
  created_at: string;
  student_profile?: StudentProfile | null;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  nim: string;
  university: string;
  faculty: string | null;
  major: string;
  entry_year: number | null;
  campus_email: string | null;
  bank_name: string | null;
  account_holder: string | null;
  verification_status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  reviewed_at: string | null;
  user?: Pick<User, "id" | "name" | "email" | "phone" | "role">;
}

export type SuspensionTag = "scam" | "abuse" | "spam" | "fake_identity" | "harassment" | "other";
export type AppealStatus = "pending" | "approved" | "rejected" | "permanent";

export interface AppealAttachment {
  id: string;
  name: string;
}

interface Appeal {
  id: number;
  message: string;
  attachments: AppealAttachment[];
  status: AppealStatus;
  admin_response: string | null;
  reviewed_at: string | null;
  created_at: string;
}

/** Yang dilihat pengguna tentang suspend akun atau kampanyenya sendiri. */
export interface SuspensionView {
  /** Null untuk akun nonaktif tanpa catatan suspend (data lama). */
  suspension: {
    tag: SuspensionTag;
    reason: string;
    is_permanent: boolean;
    suspended_at: string;
    suspended_by: string | null;
  } | null;
  appeals: Appeal[];
  can_appeal: boolean;
  appeal_block: "permanent" | "pending" | "cooldown" | "unknown" | null;
  /** Kapan banding boleh diajukan lagi; terisi saat masa tunggu setelah penolakan. */
  appeal_available_at: string | null;
}
