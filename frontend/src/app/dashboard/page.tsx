"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { CampaignGridSkeleton, FormSkeleton, PanelSkeleton } from "@/components/common/skeletons";
import { Alert } from "@/components/common/Alert";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/AuthProvider";
import { CampaignHistory } from "@/features/campaigns/components/CampaignHistory";
import { MyCampaigns } from "@/features/campaigns/components/MyCampaigns";
import { canManageCampaigns, dashboardHref, dashboardItems, parseDashboardTab } from "@/features/dashboard/nav";
import { useDashboardData } from "@/features/dashboard/useDashboardData";
import { MyDisbursementHistory } from "@/features/disbursements/components/MyDisbursementHistory";
import { DonationHistory } from "@/features/donations/components/DonationHistory";
import { StudentVerificationForm } from "@/features/students/components/StudentVerificationForm";

export default function DashboardPage() {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { profile, categories, campaigns, reachedLimit, loading, error, reload } = useDashboardData(user);
  // Tab disimpan di URL agar bisa dibuka dari sidebar halaman kelola kampanye
  const tab = parseDashboardTab(useSearchParams().get("tab"), user);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?next=/dashboard");
    }
  }, [authLoading, user, router]);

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
      description={
        <p className="flex flex-wrap items-center gap-2">
          Peran: <Badge className="bg-warning uppercase">{user.role}</Badge>
        </p>
      }
    >
      {error && (
        <Alert tone="error" title="Gagal memuat dashboard" className="mt-0 mb-6">
          {error}
          <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
            Coba lagi
          </Button>
        </Alert>
      )}
      {/* Tab disembunyikan, bukan dilepas, agar isian form tidak hilang saat berpindah tab */}
      <div hidden={tab !== "donations"}>
        <DonationHistory />
      </div>
      <div hidden={tab !== "kyc"}>
        {failed ? null : loading ? (
          <FormSkeleton fields={5} />
        ) : (
          <StudentVerificationForm
            profile={profile}
            onSubmitted={handleVerificationSubmitted}
          />
        )}
      </div>
      {tab === "history" && !failed && (loading ? <CampaignGridSkeleton count={3} /> : <CampaignHistory campaigns={campaigns} />)}
      {tab === "withdrawals" && <MyDisbursementHistory />}
      {isCampaigner && (
        <div hidden={tab !== "campaigns"}>
          {failed ? null : loading ? (
            <CampaignGridSkeleton count={3} />
          ) : (
            <MyCampaigns campaigns={campaigns} categories={categories} reachedLimit={reachedLimit} onChanged={reload} />
          )}
        </div>
      )}
    </PanelLayout>
  );
}
