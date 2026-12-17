"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Alert } from "@/components/common/Alert";
import { LoadError } from "@/components/common/LoadError";
import { DonateSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { useCampaignDetail } from "@/features/campaigns/useCampaignDetail";
import { acceptsDonations } from "@/features/campaigns/utils";
import { DonationForm } from "@/features/donations/components/DonationForm";
import { FundingSummary } from "@/features/donations/components/FundingSummary";
import { resolveAssetUrl } from "@/lib/assets";

export default function DonatePage() {
  const { slug } = useParams<{ slug: string }>();
  const { campaign, loading, error, reload } = useCampaignDetail(slug);

  if (loading) return <DonateSkeleton />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!campaign) return <CampaignNotFound />;

  const coverUrl = resolveAssetUrl(campaign.cover_image);

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <Link href={`/campaigns/${campaign.slug}`} className="mb-4 inline-block text-sm text-link">
        &larr; Kembali ke kampanye
      </Link>
      <Card>
        <CardContent>
          <div className="mb-6 flex items-center gap-4">
            {coverUrl && (
              <img
                src={coverUrl}
                alt=""
                className="size-20 shrink-0 rounded-base border-2 border-border object-cover"
              />
            )}
            <div>
              <p className="text-sm">Donasi untuk</p>
              <h1 className="text-xl">{campaign.title}</h1>
            </div>
          </div>

          <FundingSummary campaign={campaign} />
          {acceptsDonations(campaign) ? (
            <DonationForm campaign={campaign} />
          ) : (
            <Alert tone="error">Kampanye ini tidak sedang menerima donasi.</Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
