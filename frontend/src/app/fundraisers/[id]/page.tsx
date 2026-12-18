"use client";

import { Megaphone } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { LoadError } from "@/components/common/LoadError";
import { FundraiserSkeleton } from "@/components/common/skeletons";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { getFundraiser } from "@/features/campaigns/api";
import { CampaignCard } from "@/features/campaigns/components/CampaignCard";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { FundraiserHeader } from "@/features/campaigns/components/FundraiserHeader";
import { useLoad } from "@/hooks/useLoad";

export default function FundraiserPage() {
  const { id } = useParams<{ id: string }>();
  const fetchDetail = useCallback(() => getFundraiser(id), [id]);
  const { data: detail, loading, error, reload } = useLoad(fetchDetail);

  if (loading) return <FundraiserSkeleton />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!detail) return <CampaignNotFound title="Profil penggalang dana tidak ditemukan" />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <FundraiserHeader fundraiser={detail.fundraiser} />

      <h2 className="mt-10 mb-4 text-2xl">Kampanye</h2>
      {detail.campaigns.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Megaphone />
            </EmptyMedia>
            <EmptyTitle>Belum ada kampanye</EmptyTitle>
            <EmptyDescription>Penggalang dana ini belum memiliki kampanye yang sedang tampil.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {detail.campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}
    </div>
  );
}
