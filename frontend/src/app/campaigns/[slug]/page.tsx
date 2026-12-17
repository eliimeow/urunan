"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LoadingState } from "@/components/common/Loading";
import { CampaignContent } from "@/features/campaigns/components/CampaignContent";
import { CampaignHeader } from "@/features/campaigns/components/CampaignHeader";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { ReportModal } from "@/features/campaigns/components/ReportModal";
import { useCampaignDetail } from "@/features/campaigns/useCampaignDetail";
import { DonationCard } from "@/features/donations/components/DonationCard";

export default function CampaignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { campaign, engagement, loading } = useCampaignDetail(slug);
  const [reportOpen, setReportOpen] = useState(false);

  if (loading) {
    return <LoadingState label="Memuat kampanye..." className="min-h-[60vh]" />;
  }

  if (!campaign || !engagement) return <CampaignNotFound />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-4 text-sm">
        <Link href="/" className="text-link">
          Beranda
        </Link>{" "}
        / <span>{campaign.category?.name}</span>
      </div>

      <div className="space-y-6">
        <CampaignHeader
          campaign={campaign}
          engagement={engagement}
          onReport={() => setReportOpen(true)}
        />
        <CampaignContent campaign={campaign} />
        <DonationCard campaign={campaign} />
      </div>

      <ReportModal
        campaignId={campaign.id}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
