"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { AuditLogList } from "@/features/admin/components/AuditLogList";
import { CampaignModerationList } from "@/features/admin/components/CampaignModerationList";
import { DisbursementList } from "@/features/admin/components/DisbursementList";
import { ReportList } from "@/features/admin/components/ReportList";
import { StatsGrid } from "@/features/admin/components/StatsGrid";
import { StudentReviewList } from "@/features/admin/components/StudentReviewList";
import { useAdminActions } from "@/features/admin/useAdminActions";
import { useAuth } from "@/features/auth/AuthProvider";

type AdminTab = "students" | "campaigns" | "disbursements" | "reports" | "audit";

const TABS: TabItem<AdminTab>[] = [
  { value: "students", label: "Verifikasi Mahasiswa" },
  { value: "campaigns", label: "Moderasi Kampanye" },
  { value: "disbursements", label: "Pencairan Dana" },
  { value: "reports", label: "Laporan" },
  { value: "audit", label: "Audit Log" },
];

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = !authLoading && user?.role === "admin";
  const { stats, message, error, perform } = useAdminActions(isAdmin);
  const [tab, setTab] = useState<AdminTab>("students");

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace("/");
    }
  }, [authLoading, isAdmin, router]);

  if (!isAdmin) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Memuat panel admin...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Admin Panel Urunan</h1>
      <p className="mt-1 text-xs text-slate-500">
        Verifikasi mahasiswa, moderasi kampanye, pencairan dana, dan audit log.
      </p>

      {stats && <StatsGrid stats={stats} />}
      {message && (
        <Alert tone="success" dense>
          {message}
        </Alert>
      )}
      {error && (
        <Alert tone="error" dense>
          {error}
        </Alert>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Tabs items={TABS} value={tab} onChange={setTab} variant="dark" />
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {tab === "students" && <StudentReviewList perform={perform} />}
        {tab === "campaigns" && <CampaignModerationList perform={perform} />}
        {tab === "disbursements" && <DisbursementList perform={perform} />}
        {tab === "reports" && <ReportList perform={perform} />}
        {tab === "audit" && <AuditLogList />}
      </div>
    </div>
  );
}
