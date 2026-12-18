import type { Campaign } from "./campaign";
import type { PublicDonation } from "./donation";

export interface RecentDonation extends PublicDonation {
  campaign: Pick<Campaign, "title" | "slug">;
}

/** Ringkasan beranda publik. */
export interface HomeData {
  stats: {
    total_raised: number;
    donors_count: number;
    donations_count: number;
    active_campaigns: number;
  };
  spotlight: Campaign[];
  recent_donations: RecentDonation[];
}
