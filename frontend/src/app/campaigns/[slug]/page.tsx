"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LoadingState } from "@/components/common/Loading";
import { CampaignContent } from "@/features/campaigns/components/CampaignContent";
import { CampaignHeader } from "@/features/campaigns/components/CampaignHeader";
import { ReportModal } from "@/features/campaigns/components/ReportModal";
import { useCampaignDetail } from "@/features/campaigns/useCampaignDetail";
import { DonationSidebar } from "@/features/donations/components/DonationSidebar";

export default function CampaignDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { campaign, recentDonations, loading } = useCampaignDetail(slug);
  const [reportOpen, setReportOpen] = useState(false);

  if (loading) {
    return <LoadingState label="Memuat kampanye..." className="min-h-[60vh]" />;
  }

  if (!campaign) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl">Kampanye tidak ditemukan</h1>
        <Link href="/" className="mt-4 inline-block text-sm text-link">
          &larr; Kembali ke beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-4 text-sm">
        <Link href="/" className="text-link">
          Beranda
        </Link>{" "}
        / <span>{campaign.category?.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CampaignHeader campaign={campaign} onReport={() => setReportOpen(true)} />
          <CampaignContent campaign={campaign} recentDonations={recentDonations} />
        </div>

        <div className="space-y-4">
          <DonationSidebar campaign={campaign} />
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
