import type { Campaign } from "@/types";

/** Persentase dana terkumpul, dibatasi maksimal 100. */
export function fundingPercent(campaign: Pick<Campaign, "collected_amount" | "target_amount">): number {
  return Math.min(
    100,
    Math.round((campaign.collected_amount / Math.max(1, campaign.target_amount)) * 100)
  );
}
