export type UserRole = "donor" | "student" | "admin";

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

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  avatar: string | null;
  student_profile?: StudentProfile | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  is_active: boolean;
}

export interface CampaignUpdate {
  id: number;
  campaign_id: number;
  title: string;
  content: string;
  image: string | null;
  created_at: string;
}

export interface CampaignDocument {
  id: number;
  campaign_id: number;
  type: "medical" | "receipt" | "supporting" | "other";
  title: string | null;
  mime_type: string | null;
  file_size: number | null;
  created_at: string;
}

export interface Disbursement {
  id: number;
  campaign_id: number;
  amount: number;
  platform_fee: number;
  bank_name: string;
  account_number_masked?: string;
  account_holder: string;
  status: "pending" | "processed" | "failed";
  proof_path: string | null;
  note: string | null;
  processed_at: string | null;
  created_at: string;
  campaign?: {
    id: number;
    title: string;
    slug: string;
    collected_amount: number;
    user?: { id: number; name: string; email: string };
  };
}

export interface Campaign {
  id: number;
  user_id: number;
  category_id: number;
  title: string;
  slug: string;
  short_description: string;
  story: string;
  cover_image: string | null;
  target_amount: number;
  collected_amount: number;
  donors_count: number;
  deadline_at: string;
  status: "draft" | "pending_review" | "active" | "completed" | "closed" | "rejected";
  rejection_reason: string | null;
  published_at: string | null;
  is_featured: boolean;
  created_at: string;
  category?: Category;
  user?: {
    id: number;
    name: string;
    email?: string;
    avatar?: string | null;
    student_profile?: Pick<StudentProfile, "university" | "faculty" | "major" | "verification_status" | "nim"> | null;
  };
  updates?: CampaignUpdate[];
  documents?: CampaignDocument[];
  disbursements?: Disbursement[];
}

export interface PublicDonation {
  id: number;
  donor_name: string;
  is_anonymous: boolean;
  amount: number;
  message: string | null;
  paid_at: string;
}

export interface Donation {
  id: number;
  order_id: string;
  campaign_id: number;
  user_id: number;
  is_anonymous: boolean;
  message: string | null;
  amount: number;
  status: "pending" | "paid" | "failed" | "expired" | "cancelled" | "refunded";
  snap_token: string | null;
  snap_redirect_url: string | null;
  payment_type: string | null;
  paid_at: string | null;
  created_at: string;
  campaign?: Pick<Campaign, "id" | "title" | "slug" | "cover_image" | "status">;
}

export interface LeaderboardEntry {
  rank_no: number;
  user_id: number;
  donor_name: string;
  total_donated: number;
  donations_count: number;
  last_donated_at: string;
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
  created_at: string;
  user?: { id: number; name: string; email: string; role: string } | null;
}
