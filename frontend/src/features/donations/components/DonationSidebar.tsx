import { ProgressBar } from "@/components/ui/ProgressBar";
import { fundingPercent } from "@/features/campaigns/utils";
import { daysRemaining, formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { DonationForm } from "./DonationForm";

export function DonationSidebar({ campaign }: { campaign: Campaign }) {
  const daysLeft = daysRemaining(campaign.deadline_at);

  return (
    <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-medium text-slate-500">Terkumpul</p>
      <p className="text-2xl font-extrabold text-emerald-700">
        {formatRupiah(campaign.collected_amount)}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">
        dari target <span className="font-semibold">{formatRupiah(campaign.target_amount)}</span>
      </p>

      <ProgressBar percent={fundingPercent(campaign)} className="mt-3 h-2.5" />

      <div className="mt-3 flex justify-between text-xs font-semibold text-slate-700">
        <span>{campaign.donors_count} donatur</span>
        <span>{daysLeft > 0 ? `${daysLeft} hari tersisa` : "Berakhir"}</span>
      </div>

      <DonationForm campaign={campaign} />
    </div>
  );
}
