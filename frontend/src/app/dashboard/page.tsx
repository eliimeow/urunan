"use client";

import { GraduationCap, HandHeart, Megaphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormSkeleton, ListSkeleton, PanelSkeleton } from "@/components/common/skeletons";
import { Alert } from "@/components/common/Alert";
import { PanelLayout, type PanelItem } from "@/components/layout/PanelLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/AuthProvider";
import { MyCampaigns } from "@/features/campaigns/components/MyCampaigns";
import { canManageCampaigns, useDashboardData } from "@/features/dashboard/useDashboardData";
import { DonationHistory } from "@/features/donations/components/DonationHistory";
import { StudentVerificationForm } from "@/features/students/components/StudentVerificationForm";

type DashboardTab = "donations" | "kyc" | "campaigns";

const BASE_ITEMS: PanelItem<DashboardTab>[] = [
  { value: "donations", label: "Riwayat Donasi", icon: HandHeart },
  { value: "kyc", label: "Verifikasi Mahasiswa", icon: GraduationCap },
];
const CAMPAIGN_ITEM: PanelItem<DashboardTab> = { value: "campaigns", label: "Kampanye Saya", icon: Megaphone };

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { profile, categories, campaigns, reachedLimit, loading, error, reload } = useDashboardData(user);
  const [tab, setTab] = useState<DashboardTab>("donations");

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
      items={isCampaigner ? [...BASE_ITEMS, CAMPAIGN_ITEM] : BASE_ITEMS}
      value={tab}
      onChange={setTab}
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
      {isCampaigner && (
        <div hidden={tab !== "campaigns"}>
          {failed ? null : loading ? (
            <ListSkeleton rows={2} />
          ) : (
            <MyCampaigns campaigns={campaigns} categories={categories} reachedLimit={reachedLimit} onChanged={reload} />
          )}
        </div>
      )}
    </PanelLayout>
  );
}
