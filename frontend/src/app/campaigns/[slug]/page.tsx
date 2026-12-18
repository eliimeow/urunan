"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LoadError } from "@/components/common/LoadError";
import { Reveal } from "@/components/common/Reveal";
import { CampaignDetailSkeleton } from "@/components/common/skeletons";
import { CampaignContent } from "@/features/campaigns/components/CampaignContent";
import { CampaignHeader } from "@/features/campaigns/components/CampaignHeader";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { ReportModal } from "@/features/campaigns/components/ReportModal";
import { useCampaignDetail } from "@/features/campaigns/useCampaignDetail";
import { DonationCard } from "@/features/donations/components/DonationCard";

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
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Reveal from="above" step={0} className="mb-4 text-sm">
        <Link href="/" className="text-link">
          Beranda
        </Link>{" "}
        / <span>{campaign.category?.name}</span>
      </Reveal>

      <div className="space-y-6">
        <Reveal>
          <CampaignHeader
            campaign={campaign}
            engagement={engagement}
            onReport={() => setReportOpen(true)}
          />
        </Reveal>
        <Reveal>
          <CampaignContent campaign={campaign} />
        </Reveal>
        <Reveal>
          <DonationCard campaign={campaign} />
        </Reveal>
      </div>

      <ReportModal
        campaignId={campaign.id}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
