import { resolveAssetUrl } from "@/lib/assets";
import type { Campaign } from "@/types";

/** Persentase dana terkumpul. Bisa lebih dari 100, karena donasi tetap diterima setelah target tercapai. */
export function fundingPercent(campaign: Pick<Campaign, "collected_amount" | "target_amount">): number {
  return Math.round((campaign.collected_amount / Math.max(1, campaign.target_amount)) * 100);
}

/** Tonggak target yang sudah dilewati. Dihitung dari nominalnya, karena persen yang dibulatkan bisa 100 sebelum waktunya. */
export function fundingMilestone(campaign: Pick<Campaign, "collected_amount" | "target_amount">): 50 | 100 | null {
  if (campaign.collected_amount >= campaign.target_amount) return 100;
  return campaign.collected_amount * 2 >= campaign.target_amount ? 50 : null;
}

/** Profil publik penggalang dana baru ada setelah kampanyenya lolos peninjauan. */
export function isPublished(campaign: Pick<Campaign, "status">): boolean {
  return !["draft", "pending_review", "rejected", "suspended"].includes(campaign.status);
}

export function acceptsDonations(campaign: Pick<Campaign, "status" | "deadline_at">): boolean {
  return campaign.status === "active" && new Date(campaign.deadline_at).getTime() > Date.now();
}

export type HistoryStatus = "suspended" | "permanent" | "closed" | "completed";

/** Status di riwayat kampanye; null bila kampanye masih berjalan atau masih diproses. */
export function historyStatus(campaign: Pick<Campaign, "status" | "active_suspension">): HistoryStatus | null {
  switch (campaign.status) {
    case "suspended":
      return campaign.active_suspension?.is_permanent ? "permanent" : "suspended";
    case "closed":
    case "completed":
      return campaign.status;
    default:
      return null;
  }
}

/** URL semua foto tanpa duplikat; sampul bisa juga merupakan salah satu foto galeri. */
export function campaignPhotos(campaign: Pick<Campaign, "cover_image" | "images">): string[] {
  const paths = [campaign.cover_image, ...(campaign.images ?? []).map((image) => image.path)];
  return Array.from(new Set(paths))
    .map(resolveAssetUrl)
    .filter((url): url is string => url !== null);
}

const COVER_COLORS = ["bg-info", "bg-warning", "bg-accent", "bg-main"];

/** Warna sampul bila kampanye tidak punya gambar; tetap sama untuk kategori yang sama. */
export function coverColor(campaign: Pick<Campaign, "category_id">): string {
  return COVER_COLORS[campaign.category_id % COVER_COLORS.length];
}

/** Sama dengan CampaignDocument::MAX_PER_CAMPAIGN di backend. */
export const MAX_DOCUMENTS = 5;
