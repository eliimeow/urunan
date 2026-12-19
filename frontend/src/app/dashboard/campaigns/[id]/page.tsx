"use client";

import { ExternalLink } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FriendsLifting } from "@/components/common/illustrations";
import { LoadError } from "@/components/common/LoadError";
import { PanelSkeleton } from "@/components/common/skeletons";
import { StatusBadge } from "@/components/common/StatusBadge";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { useAuth } from "@/features/auth/AuthProvider";
import { getManagedCampaign, getMyCampaigns } from "@/features/campaigns/api";
import { CampaignNotFound } from "@/features/campaigns/components/CampaignNotFound";
import { CampaignManager } from "@/features/campaigns/components/manage/CampaignManager";
import { historyStatus } from "@/features/campaigns/utils";
import { canManageCampaigns, dashboardHref, dashboardItems } from "@/features/dashboard/nav";
import { useLoad } from "@/hooks/useLoad";
import type { Campaign } from "@/types";

export default function ManageCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!user) router.replace(`/login?next=/dashboard/campaigns/${id}`);
    else if (!canManageCampaigns(user)) router.replace("/dashboard");
  }, [authLoading, user, router, id]);

  if (authLoading || !user || !canManageCampaigns(user)) return <PanelSkeleton />;

  return <ManageCampaign key={id} id={Number(id)} user={user} />;
}

function ManageCampaign({ id, user }: { id: number; user: NonNullable<ReturnType<typeof useAuth>["user"]> }) {
  const router = useRouter();
  const fetchCampaign = useCallback(() => getManagedCampaign(id), [id]);
  const { data: campaign, loading, error, reload } = useLoad(fetchCampaign);
  const [mine, setMine] = useState<Campaign[]>([]);

  useEffect(() => {
    getMyCampaigns()
      .then((data) => setMine(data.campaigns))
      .catch(() => {}); // Sidebar tetap berguna tanpa daftar kampanye
  }, []);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!campaign) return loading ? <PanelSkeleton /> : <CampaignNotFound />;

  // Admin bisa membuka kampanye orang lain, yang tidak ada di daftarnya sendiri
  const inHistory = historyStatus(campaign) !== null;
  const listed = inHistory || mine.some((item) => item.id === campaign.id) ? mine : [campaign, ...mine];
  const isPublic = campaign.status === "active" || campaign.status === "completed";

  return (
    <PanelLayout
      user={user}
      label="Dashboard"
      items={dashboardItems(user, listed)}
      value={inHistory ? "history" : `campaign-${campaign.id}`}
      onChange={(value) => router.push(dashboardHref(value))}
      title={campaign.title}
      art={<FriendsLifting />}
      description={
        <span className="flex flex-wrap items-center gap-3">
          <StatusBadge status={campaign.suspension_view?.suspension?.is_permanent ? "permanent" : campaign.status} />
          {campaign.category?.name}
          {isPublic && (
            <a href={`/campaigns/${campaign.slug}`} target="_blank" rel="noopener" className="text-link inline-flex items-center gap-1">
              Lihat halaman publik <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          )}
        </span>
      }
    >
      <CampaignManager campaign={campaign} isOwner={campaign.user_id === user.id} onChanged={reload} />
    </PanelLayout>
  );
}
