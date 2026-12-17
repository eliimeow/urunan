"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LoadingState } from "@/components/common/Loading";
import { getFundraiser, type FundraiserDetail } from "@/features/campaigns/api";
import { CampaignCard } from "@/features/campaigns/components/CampaignCard";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { FundraiserHeader } from "@/features/campaigns/components/FundraiserHeader";

export default function FundraiserPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<FundraiserDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFundraiser(id)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState label="Memuat profil..." className="min-h-[60vh]" />;
  if (!detail) return <CampaignNotFound title="Profil penggalang dana tidak ditemukan" />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <FundraiserHeader fundraiser={detail.fundraiser} />

      <h2 className="mt-10 mb-4 text-2xl">Kampanye</h2>
      {detail.campaigns.length === 0 ? (
        <p className="text-sm">Belum ada kampanye yang sedang tampil.</p>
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
