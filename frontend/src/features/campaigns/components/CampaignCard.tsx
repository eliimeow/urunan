import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Hint } from "@/components/common/Hint";
import { ProgressBar } from "@/components/common/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { daysRemaining, formatNumber, formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { acceptsDonations, fundingPercent } from "../utils";
import { CampaignCover } from "./CampaignCover";

interface CampaignCardProps {
  campaign: Campaign;
  /** Halaman kelola; bila diisi, kartu membukanya di tab baru alih-alih halaman publik. */
  manageHref?: string;
  /** Lencana tambahan di atas sampul, misalnya status kampanye. */
  badge?: ReactNode;
}

export function CampaignCard({ campaign, manageHref, badge }: CampaignCardProps) {
  const percent = fundingPercent(campaign);
  const daysLeft = daysRemaining(campaign.deadline_at);
  const action = manageHref ? "Kelola Kampanye" : acceptsDonations(campaign) ? "Baca & Bantu" : "Lihat Kampanye";

  return (
    <Link
      href={manageHref ?? `/campaigns/${campaign.slug}`}
      target={manageHref ? "_blank" : undefined}
      aria-label={manageHref ? `Kelola ${campaign.title} (membuka tab baru)` : undefined}
      data-cursor-outline="content"
      className="group min-w-0 rounded-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Card className="h-full gap-0 overflow-hidden py-0 transition-all group-hover:translate-x-boxShadowX group-hover:translate-y-boxShadowY group-hover:shadow-none">
        <div className="relative">
          <CampaignCover campaign={campaign} className="h-36 sm:h-44" />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {badge}
            {campaign.category && <Badge variant="neutral">{campaign.category.name}</Badge>}
            {campaign.is_featured && <Badge className="bg-danger font-heading">Mendesak</Badge>}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0">{campaign.user?.name}</span>
            {campaign.user?.student_profile?.verification_status === "approved" && (
              <Hint label="KTM dan identitas sudah diperiksa admin">
                <span>
                  <Badge className="bg-main">Terverifikasi</Badge>
                </span>
              </Hint>
            )}
          </div>

          <h3 className="line-clamp-2 text-lg leading-snug">{campaign.title}</h3>
          <p className="mt-1.5 line-clamp-2 text-sm">{campaign.short_description}</p>

          <div className="mt-auto pt-4">
            <ProgressBar percent={percent} />

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-xl font-heading">{formatRupiah(campaign.collected_amount)}</p>
              <p className="text-sm font-heading">{formatNumber(percent)}%</p>
            </div>
            <p className="text-sm">terkumpul dari {formatRupiah(campaign.target_amount)}</p>
            <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
              <p>{campaign.donors_count} donatur</p>
              <p className="font-heading">{daysLeft > 0 ? `${daysLeft} hari lagi` : "Berakhir"}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t-2 border-border px-4 py-3 text-sm font-heading transition-colors group-hover:bg-main">
          {action}
          <ArrowRight
            className="size-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </div>
      </Card>
    </Link>
  );
}
