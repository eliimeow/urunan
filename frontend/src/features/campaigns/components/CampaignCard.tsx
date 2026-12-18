import Link from "next/link";
import type { ReactNode } from "react";
import { Hint } from "@/components/common/Hint";
import { ProgressBar } from "@/components/common/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { resolveAssetUrl } from "@/lib/assets";
import { daysRemaining, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { coverColor, fundingPercent } from "../utils";

interface CampaignCardProps {
  campaign: Campaign;
  /** Halaman kelola; bila diisi, kartu membukanya di tab baru alih-alih halaman publik. */
  manageHref?: string;
  /** Lencana tambahan di atas sampul, misalnya status kampanye. */
  badge?: ReactNode;
}

export function CampaignCard({ campaign, manageHref, badge }: CampaignCardProps) {
  const coverUrl = resolveAssetUrl(campaign.cover_image);
  const percent = fundingPercent(campaign);
  const daysLeft = daysRemaining(campaign.deadline_at);

  return (
    <Link
      href={manageHref ?? `/campaigns/${campaign.slug}`}
      target={manageHref ? "_blank" : undefined}
      aria-label={manageHref ? `Kelola ${campaign.title} (membuka tab baru)` : undefined}
      className="group rounded-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Card className="h-full gap-0 overflow-hidden py-0 transition-all group-hover:translate-x-boxShadowX group-hover:translate-y-boxShadowY group-hover:shadow-none">
        <div className={cn("relative h-44 w-full border-b-2 border-border", coverColor(campaign))}>
          {coverUrl ? (
            <img src={coverUrl} alt={campaign.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-4 pt-8 text-center">
              <p className="line-clamp-2 text-xl font-heading">
                {campaign.user?.student_profile?.university ?? "Kampus Indonesia"}
              </p>
            </div>
          )}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {badge}
            {campaign.category && <Badge variant="neutral">{campaign.category.name}</Badge>}
            {campaign.is_featured && <Badge className="bg-danger font-heading">Mendesak</Badge>}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            <span>{campaign.user?.name}</span>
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

            <div className="mt-3 flex items-end justify-between text-sm">
              <div>
                <p>Terkumpul {percent}%</p>
                <p className="text-base font-heading">{formatRupiah(campaign.collected_amount)}</p>
              </div>
              <div className="text-right">
                <p>{campaign.donors_count} donatur</p>
                <p className="font-heading">{daysLeft > 0 ? `${daysLeft} hari lagi` : "Berakhir"}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
