import { ProgressBar } from "@/components/common/ProgressBar";
import { fundingPercent } from "@/features/campaigns/utils";
import { daysRemaining, formatNumber, formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";

export function FundingSummary({ campaign }: { campaign: Campaign }) {
  const percent = fundingPercent(campaign);
  const daysLeft = daysRemaining(campaign.deadline_at);

  return (
    <div>
      <p className="text-sm">Terkumpul</p>
      <p className="text-3xl font-heading">{formatRupiah(campaign.collected_amount)}</p>
      <p className="mt-0.5 text-sm">
        dari target <span className="font-heading">{formatRupiah(campaign.target_amount)}</span>
      </p>

      <ProgressBar percent={percent} className="mt-4" />
      <p className="mt-2 text-sm font-heading">{formatNumber(percent)}% terkumpul</p>

      <div className="mt-1 flex justify-between text-sm font-heading">
        <span>{campaign.donors_count} donatur</span>
        <span>{daysLeft > 0 ? `${daysLeft} hari tersisa` : "Berakhir"}</span>
      </div>
    </div>
  );
}
