"use client";

import { Banknote, Flag, GraduationCap, Megaphone, ScrollText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoadingState } from "@/components/common/Loading";
import { PanelLayout, type PanelItem } from "@/components/layout/PanelLayout";
import { Card, CardContent } from "@/components/ui/card";
import { AuditLogList } from "@/features/admin/components/AuditLogList";
import { CampaignModerationList } from "@/features/admin/components/CampaignModerationList";
import { DisbursementList } from "@/features/admin/components/DisbursementList";
import { ReportList } from "@/features/admin/components/ReportList";
import { StatsGrid } from "@/features/admin/components/StatsGrid";
import { StudentReviewList } from "@/features/admin/components/StudentReviewList";
import { useAdminActions } from "@/features/admin/useAdminActions";
import { useAuth } from "@/features/auth/AuthProvider";

type AdminTab = "students" | "campaigns" | "disbursements" | "reports" | "audit";

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = !authLoading && user?.role === "admin";
  const { stats, perform } = useAdminActions(isAdmin);
  const [tab, setTab] = useState<AdminTab>("students");

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace("/");
    }
  }, [authLoading, isAdmin, router]);

  if (!isAdmin || !user) {
    return <LoadingState label="Memuat panel admin..." className="min-h-[60vh]" />;
  }

  const items: PanelItem<AdminTab>[] = [
    { value: "students", label: "Verifikasi Mahasiswa", icon: GraduationCap, count: stats?.pending_students },
    { value: "campaigns", label: "Moderasi Kampanye", icon: Megaphone, count: stats?.pending_campaigns },
    { value: "disbursements", label: "Pencairan Dana", icon: Banknote, count: stats?.pending_disbursements },
    { value: "reports", label: "Laporan", icon: Flag, count: stats?.open_reports },
    { value: "audit", label: "Audit Log", icon: ScrollText },
  ];

  return (
    <PanelLayout
      user={user}
      label="Kelola Platform"
      items={items}
      value={tab}
      onChange={setTab}
      title="Admin Panel Urunan"
      description="Verifikasi mahasiswa, moderasi kampanye, pencairan dana, dan audit log."
    >
      {stats && <StatsGrid stats={stats} />}

      <Card className="mt-6">
        <CardContent>
          <h2 className="mb-4 text-xl">{items.find((item) => item.value === tab)?.label}</h2>
          {tab === "students" && <StudentReviewList perform={perform} />}
          {tab === "campaigns" && <CampaignModerationList perform={perform} />}
          {tab === "disbursements" && <DisbursementList perform={perform} />}
          {tab === "reports" && <ReportList perform={perform} />}
          {tab === "audit" && <AuditLogList />}
        </CardContent>
      </Card>
    </PanelLayout>
  );
}
