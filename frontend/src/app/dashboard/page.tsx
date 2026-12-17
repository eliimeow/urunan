"use client";

import { GraduationCap, HandHeart, Megaphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoadingState } from "@/components/common/Loading";
import { PanelLayout, type PanelItem } from "@/components/layout/PanelLayout";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/features/auth/AuthProvider";
import { MyCampaigns } from "@/features/campaigns/components/MyCampaigns";
import { canManageCampaigns, useDashboardData } from "@/features/dashboard/useDashboardData";
import { DonationHistory } from "@/features/donations/components/DonationHistory";
import { StudentVerificationForm } from "@/features/students/components/StudentVerificationForm";
import { runAction } from "@/lib/run-action";

type DashboardTab = "donations" | "kyc" | "campaigns";

const BASE_ITEMS: PanelItem<DashboardTab>[] = [
  { value: "donations", label: "Riwayat Donasi", icon: HandHeart },
  { value: "kyc", label: "Verifikasi Mahasiswa", icon: GraduationCap },
];
const CAMPAIGN_ITEM: PanelItem<DashboardTab> = { value: "campaigns", label: "Kampanye Saya", icon: Megaphone };

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { profile, categories, campaigns, loading, reload } = useDashboardData(user);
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
    return <LoadingState label="Memuat dashboard..." className="min-h-[60vh]" />;
  }

  const isCampaigner = canManageCampaigns(user);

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
      {/* Tab disembunyikan, bukan dilepas, agar isian form tidak hilang saat berpindah tab */}
      <div hidden={tab !== "donations"}>
        <DonationHistory />
      </div>
      <div hidden={tab !== "kyc"}>
        {loading ? (
          <LoadingState label="Memuat data verifikasi..." />
        ) : (
          <StudentVerificationForm
            profile={profile}
            run={runAction}
            onSubmitted={handleVerificationSubmitted}
          />
        )}
      </div>
      {isCampaigner && (
        <div hidden={tab !== "campaigns"}>
          {loading ? (
            <LoadingState label="Memuat kampanye Anda..." />
          ) : (
            <MyCampaigns campaigns={campaigns} categories={categories} run={runAction} onChanged={reload} />
          )}
        </div>
      )}
    </PanelLayout>
  );
}
