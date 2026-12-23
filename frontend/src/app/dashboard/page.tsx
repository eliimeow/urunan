"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CampaignGridSkeleton, FormSkeleton, PanelSkeleton } from "@/components/common/skeletons";
import { Alert } from "@/components/common/Alert";
import { StudyDesk } from "@/components/common/illustrations";
import { PanelCard } from "@/components/common/PanelCard";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActivityHistory } from "@/features/activity/components/ActivityHistory";
import { PasswordForm } from "@/features/auth/components/PasswordForm";
import { PrivacySettingsPanel } from "@/features/auth/components/PrivacySettingsPanel";
import { useRequireAuth } from "@/features/auth/useRequireAuth";
import { CampaignHistory } from "@/features/campaigns/components/CampaignHistory";
import { MyCampaigns } from "@/features/campaigns/components/MyCampaigns";
import { SavedCampaigns } from "@/features/campaigns/components/SavedCampaigns";
import { canManageCampaigns, dashboardHref, dashboardItems, parseDashboardTab } from "@/features/dashboard/nav";
import { useDashboardData } from "@/features/dashboard/useDashboardData";
import { MyDisbursementHistory } from "@/features/disbursements/components/MyDisbursementHistory";
import { DonationHistory } from "@/features/donations/components/DonationHistory";
import { MyImpact } from "@/features/donations/components/MyImpact";
import { MyTierBadge } from "@/features/donations/components/MyTierBadge";
import { ThankYouCardCollection } from "@/features/donations/components/ThankYouCardCollection";
import { NotificationList } from "@/features/notifications/components/NotificationList";
import { StudentVerificationForm } from "@/features/students/components/StudentVerificationForm";
import { ROLE_LABELS } from "@/lib/role";

export default function DashboardPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useRequireAuth();
  const { profile, categories, campaigns, reachedLimit, loading, error, reload } = useDashboardData(user);
  // Tab disimpan di URL agar bisa dibuka dari sidebar halaman kelola kampanye
  const tab = parseDashboardTab(useSearchParams().get("tab"), user);

  async function handleVerificationSubmitted() {
    await refreshUser();
    await reload();
  }

  if (authLoading || !user) {
    return <PanelSkeleton />;
  }

  const isCampaigner = canManageCampaigns(user);
  // Gagal di muat pertama: form tidak ditampilkan agar tidak terlihat kosong
  const failed = Boolean(error) && !profile && campaigns.length === 0;

  return (
    <PanelLayout
      user={user}
      label="Dashboard"
      items={dashboardItems(user, campaigns)}
      value={tab}
      onChange={(value) => router.push(dashboardHref(value))}
      title={`Halo, ${user.name}`}
      art={<StudyDesk />}
      description={
        <div className="flex flex-wrap items-center gap-2">
          Peran: <Badge className="bg-warning uppercase">{ROLE_LABELS[user.role]}</Badge>
          <MyTierBadge />
        </div>
      }
    >
      {error && (
        <Alert tone="error" title="Gagal memuat dashboard" className="mt-6">
          {error}
          <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
            Coba lagi
          </Button>
        </Alert>
      )}
      {/* Tab disembunyikan, bukan dilepas, agar isian form tidak hilang saat berpindah tab */}
      <div hidden={tab !== "donations"}>
        <MyImpact name={user.name} />
        <DonationHistory />
      </div>
      {tab === "saved" && <SavedCampaigns />}
      {tab === "notifications" && <NotificationList />}
      {tab === "cards" && <ThankYouCardCollection />}
      <div hidden={tab !== "kyc"}>
        {failed ? null : loading ? (
          <div className="mt-6">
            <FormSkeleton fields={5} />
          </div>
        ) : (
          <StudentVerificationForm
            profile={profile}
            onSubmitted={handleVerificationSubmitted}
          />
        )}
      </div>
      {tab === "history" && <CampaignHistory campaigns={loading || failed ? null : campaigns} />}
      {tab === "withdrawals" && <MyDisbursementHistory />}
      {tab === "activity" && <ActivityHistory categories={categories} isCampaigner={isCampaigner} />}
      {tab === "privacy" && <PrivacySettingsPanel user={user} />}
      {tab === "account" && (
        <PanelCard title="Akun" className="mt-6">
          <PasswordForm user={user} />
        </PanelCard>
      )}
      {isCampaigner && (
        <div hidden={tab !== "campaigns"}>
          {failed ? null : loading ? (
            <div className="mt-6">
              <CampaignGridSkeleton count={3} />
            </div>
          ) : (
            <MyCampaigns campaigns={campaigns} categories={categories} reachedLimit={reachedLimit} onChanged={reload} />
          )}
        </div>
      )}
    </PanelLayout>
  );
}
