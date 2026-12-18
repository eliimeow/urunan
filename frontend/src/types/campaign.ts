import type { Disbursement } from "./disbursement";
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
  /** Hanya di daftar kampanye milik sendiri; null bila tidak sedang disuspend. */
  suspension_view?: SuspensionView | null;
  /** Hanya di daftar admin. */
  active_suspension?: CampaignSuspension | null;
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
