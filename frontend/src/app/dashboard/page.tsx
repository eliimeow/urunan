"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { useAuth } from "@/features/auth/AuthProvider";
import { MyCampaigns } from "@/features/campaigns/components/MyCampaigns";
import { canManageCampaigns, useDashboardData } from "@/features/dashboard/useDashboardData";
import { DonationHistory } from "@/features/donations/components/DonationHistory";
import { StudentVerificationForm } from "@/features/students/components/StudentVerificationForm";
import { useActionFeedback } from "@/hooks/useActionFeedback";

type DashboardTab = "donations" | "kyc" | "campaigns";

const BASE_TABS: TabItem<DashboardTab>[] = [
  { value: "donations", label: "Riwayat Donasi" },
  { value: "kyc", label: "Verifikasi Mahasiswa" },
];
const CAMPAIGN_TAB: TabItem<DashboardTab> = { value: "campaigns", label: "Kampanye Saya" };

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { donations, profile, categories, campaigns, reload } = useDashboardData(user);
  const { message, error, run } = useActionFeedback();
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
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">Memuat dashboard...</div>;
  }

  const isCampaigner = canManageCampaigns(user);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Halo, {user.name}</h1>
          <p className="text-xs text-slate-500">
            Peran: <span className="font-semibold uppercase text-emerald-700">{user.role}</span> &bull;{" "}
            {user.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Tabs
            items={isCampaigner ? [...BASE_TABS, CAMPAIGN_TAB] : BASE_TABS}
            value={tab}
            onChange={setTab}
            variant="primary"
          />
        </div>
      </div>

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {/* Tab disembunyikan, bukan dilepas, agar isian form tidak hilang saat berpindah tab */}
      <div hidden={tab !== "donations"}>
        <DonationHistory donations={donations} />
      </div>
      <div hidden={tab !== "kyc"}>
        <StudentVerificationForm profile={profile} run={run} onSubmitted={handleVerificationSubmitted} />
      </div>
      {isCampaigner && (
        <div hidden={tab !== "campaigns"}>
          <MyCampaigns campaigns={campaigns} categories={categories} run={run} onChanged={reload} />
        </div>
      )}
    </div>
  );
}
