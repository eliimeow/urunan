import { ProgressBar } from "@/components/common/ProgressBar";
import { Card, CardContent } from "@/components/ui/card";
import { fundingPercent } from "@/features/campaigns/utils";
import { daysRemaining, formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { DonationForm } from "./DonationForm";

export function DonationSidebar({ campaign }: { campaign: Campaign }) {
  const daysLeft = daysRemaining(campaign.deadline_at);

  return (
    <Card className="sticky top-24">
      <CardContent>
        <p className="text-sm">Terkumpul</p>
        <p className="text-3xl font-heading">
          {formatRupiah(campaign.collected_amount)}
        </p>
        <p className="mt-0.5 text-sm">
          dari target <span className="font-heading">{formatRupiah(campaign.target_amount)}</span>
        </p>

        <ProgressBar percent={fundingPercent(campaign)} className="mt-4" />

        <div className="mt-3 flex justify-between text-sm font-heading">
          <span>{campaign.donors_count} donatur</span>
          <span>{daysLeft > 0 ? `${daysLeft} hari tersisa` : "Berakhir"}</span>
        </div>

        <DonationForm campaign={campaign} />
      </CardContent>
    </Card>
  );
}
