"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { LoadError } from "@/components/common/LoadError";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { Reveal } from "@/components/common/Reveal";
import { CampaignDetailSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { CampaignContent } from "@/features/campaigns/components/CampaignContent";
import { CampaignHero } from "@/features/campaigns/components/CampaignHero";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { ReportModal } from "@/features/campaigns/components/ReportModal";
import { useCampaignDetail } from "@/features/campaigns/useCampaignDetail";
import { acceptsDonations } from "@/features/campaigns/utils";
import { DonateButton, DonationCard } from "@/features/donations/components/DonationCard";

export default function CampaignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { campaign, engagement, loading, error, reload } = useCampaignDetail(slug);
  const [reportOpen, setReportOpen] = useState(false);

  if (loading) {
    return <CampaignDetailSkeleton />;
  }

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!campaign || !engagement) return <CampaignNotFound />;

  return (
    <div>
      <CampaignHero campaign={campaign} engagement={engagement} />

      <div className="relative isolate">
        <PageBackdrop />
        <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 pt-10 pb-32 lg:grid-cols-[1fr_22rem]">
          {/* Di ponsel dana dan tombol donasi tampil sebelum cerita; di desktop menempel di samping */}
          <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
            <Reveal from="right">
              <DonationCard campaign={campaign} />
            </Reveal>
            <Reveal from="right" className="flex flex-wrap items-center justify-between gap-3 text-sm">
              Ada yang janggal?
              <Button variant="neutral" size="sm" onClick={() => setReportOpen(true)}>
                Laporkan Kampanye
              </Button>
            </Reveal>
          </aside>

          <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
            <Reveal from="left">
              <CampaignContent campaign={campaign} />
            </Reveal>
            {acceptsDonations(campaign) && (
              <Reveal className="lg:hidden">
                <DonateButton campaign={campaign} />
              </Reveal>
            )}
          </div>
        </div>
      </div>

      <ReportModal
        campaignId={campaign.id}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
