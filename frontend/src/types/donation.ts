import type { Campaign } from "./campaign";
import type { Tier } from "./tier";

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

/** Ringkasan donasi lunas milik pengguna. */
export interface DonationImpact {
  total_donated: number;
  /** Kampanye unik; berdonasi berkali-kali ke kampanye yang sama dihitung satu. */
  campaigns_count: number;
  donations_count: number;
}

export interface PublicDonation {
  id: number;
  donor_name: string;
  is_anonymous: boolean;
  amount: number;
  message: string | null;
  paid_at: string;
}

/** Donasi di daftar donatur kampanye. */
export interface CampaignDonation extends PublicDonation {
  /** Null bila nama atau tier donatur disembunyikan. */
  tier: Tier | null;
}

export interface LeaderboardEntry {
  rank_no: number;
  /** Null bila donatur menyembunyikan namanya. */
  user_id: number | null;
  donor_name: string;
  /** Null bila nama atau tier donatur disembunyikan. */
  tier: Tier | null;
  total_donated: number;
  donations_count: number;
  last_donated_at: string;
}
