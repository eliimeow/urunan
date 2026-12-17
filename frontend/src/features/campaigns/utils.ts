import type { Campaign } from "@/types";

/** Persentase dana terkumpul, dibatasi maksimal 100. */
export function fundingPercent(campaign: Pick<Campaign, "collected_amount" | "target_amount">): number {
  return Math.min(
    100,
    Math.round((campaign.collected_amount / Math.max(1, campaign.target_amount)) * 100)
  );
}

const COVER_COLORS = ["bg-info", "bg-warning", "bg-accent", "bg-main"];

/** Warna sampul bila kampanye tidak punya gambar; tetap sama untuk kategori yang sama. */
export function coverColor(campaign: Pick<Campaign, "category_id">): string {
  return COVER_COLORS[campaign.category_id % COVER_COLORS.length];
}
