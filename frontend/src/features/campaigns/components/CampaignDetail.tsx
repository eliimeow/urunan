"use client";

import { useState } from "react";
import { LoadError } from "@/components/common/LoadError";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { Reveal } from "@/components/common/Reveal";
import { CampaignDetailSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { DonateButton, DonationCard } from "@/features/donations/components/DonationCard";
import { useCampaignDetail } from "../useCampaignDetail";
import { acceptsDonations } from "../utils";
import { CampaignContent } from "./CampaignContent";
import { CampaignHero } from "./CampaignHero";
import { CampaignNotFound } from "./CampaignNotFound";
import { ReportModal } from "./ReportModal";

/** Halaman satu kampanye untuk publik. */
export function CampaignDetail({ slug }: { slug: string }) {
  const { campaign, engagement, isSaved, loading, error, reload } = useCampaignDetail(slug);
  const [reportOpen, setReportOpen] = useState(false);

  if (loading) {
    return <CampaignDetailSkeleton />;
  }

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!campaign || !engagement) return <CampaignNotFound />;

  return (
    <div>
      <CampaignHero campaign={campaign} engagement={engagement} isSaved={isSaved} />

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
