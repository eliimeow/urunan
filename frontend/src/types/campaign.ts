import type { Disbursement } from "./disbursement";
import type { Tier } from "./tier";
import type { StudentProfile, SuspensionTag, SuspensionView } from "./user";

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

export interface CampaignImage {
  id: number;
  campaign_id: number;
  path: string;
}

export type ReactionType = "like" | "dislike";

export interface CampaignEngagement {
  likes_count: number;
  dislikes_count: number;
  my_reaction: ReactionType | null;
}

/** Profil publik penggalang dana. */
export interface Fundraiser {
  id: number;
  name: string;
  avatar: string | null;
  joined_at: string;
  /** Null bila disembunyikan. */
  tier: Tier | null;
  student_profile: Pick<
    StudentProfile,
    "university" | "faculty" | "major" | "verification_status"
  > | null;
  campaigns_count: number;
  total_collected: number;
  total_donors: number;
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
  views_count: number;
  deadline_at: string;
  status: "draft" | "pending_review" | "active" | "completed" | "closed" | "rejected" | "suspended";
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
  images?: CampaignImage[];
  documents?: CampaignDocument[];
  disbursements?: Disbursement[];
  /** Di daftar admin (dengan nama adminnya) dan daftar milik sendiri. */
  active_suspension?: CampaignSuspension | null;
}

/** Kampanye di halaman kelola, lengkap dengan isi yang bisa diubah pemiliknya. */
export interface ManagedCampaign extends Campaign {
  updates: CampaignUpdate[];
  images: CampaignImage[];
  documents: CampaignDocument[];
  disbursements: Disbursement[];
  /** Dana terkumpul dikurangi pencairan yang menunggu atau sudah diproses. */
  available_balance: number;
  /** Null bila tidak sedang disuspend. */
  suspension_view: SuspensionView | null;
}

/** Satu pemakaian dana yang sudah cair, dicatat penggalang dana. */
export interface CampaignExpense {
  id: number;
  title: string;
  amount: number;
  /** "YYYY-MM-DD" */
  spent_on: string;
  receipt: string | null;
}

export interface FundUsage {
  collected: number;
  disbursed: number;
  used: number;
  disbursements: Pick<Disbursement, "id" | "amount" | "processed_at">[];
  expenses: CampaignExpense[];
}

/** Satu titik grafik: satu hari atau beberapa hari, tergantung rentangnya. */
export interface CampaignStatsPoint {
  start: string;
  end: string;
  amount: number;
  donations: number;
  donors: number;
  /** Bagian anonim dari `amount` dan `donors`. */
  anonymous_amount: number;
  anonymous_donors: number;
}

interface CampaignStatsTotals {
  amount: number;
  donors: number;
}

export interface TopDonor {
  user_id: number;
  name: string;
  avatar: string | null;
  /** Null bila disembunyikan. */
  tier: Tier | null;
  total: number;
  donations: number;
}

export interface CampaignStats {
  donations_count: number;
  /** Tiap donasi anonim dihitung sebagai satu orang. */
  donors_count: number;
  series: CampaignStatsPoint[];
  /** Total rentang terpilih dan rentang sama panjang sebelumnya. */
  current: CampaignStatsTotals;
  previous: CampaignStatsTotals;
  top_donors: TopDonor[];
}

/** Suspend kampanye yang sedang berlaku, seperti dilihat admin. */
export interface CampaignSuspension {
  id: number;
  tag: SuspensionTag;
  reason: string;
  is_permanent: boolean;
  created_at: string;
  admin?: { id: number; name: string } | null;
}
