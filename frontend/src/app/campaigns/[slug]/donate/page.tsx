"use client";

import { useParams } from "next/navigation";
import { Alert } from "@/components/common/Alert";
import { LoadError } from "@/components/common/LoadError";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { DonateSkeleton } from "@/components/common/skeletons";
import { useRequireAuth } from "@/features/auth/useRequireAuth";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { useCampaignDetail } from "@/features/campaigns/useCampaignDetail";
import { acceptsDonations } from "@/features/campaigns/utils";
import { DonateHero } from "@/features/donations/components/DonateHero";
import { DonationGate } from "@/features/donations/components/DonationGate";

export default function DonatePage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useRequireAuth();
  const { campaign, loading, error, reload } = useCampaignDetail(slug);

  if (!user || loading) return <DonateSkeleton />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!campaign) return <CampaignNotFound />;

  return (
    <div>
      <DonateHero campaign={campaign} />
      <div className="relative isolate">
        <PageBackdrop />
        <div className="mx-auto max-w-5xl px-4 pt-10 pb-32">
          {acceptsDonations(campaign) ? (
            <DonationGate campaign={campaign} user={user} />
          ) : (
            <Alert tone="error" className="mt-0">
              Kampanye ini tidak sedang menerima donasi.
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}
