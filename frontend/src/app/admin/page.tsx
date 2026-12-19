"use client";

import { Banknote, Flag, GraduationCap, Megaphone, PanelsTopLeft, Scale, ScrollText, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ReviewArt } from "@/components/common/illustrations";
import { PanelCard } from "@/components/common/PanelCard";
import { PanelSkeleton } from "@/components/common/skeletons";
import { PanelLayout, type PanelEntry } from "@/components/layout/PanelLayout";
import { AppealList } from "@/features/admin/components/AppealList";
import { AuditLogList } from "@/features/admin/components/AuditLogList";
import { CampaignModerationList } from "@/features/admin/components/CampaignModerationList";
import { DisbursementList } from "@/features/admin/components/DisbursementList";
import { ReportList } from "@/features/admin/components/ReportList";
import { StatsGrid } from "@/features/admin/components/StatsGrid";
import { UserManagementList } from "@/features/admin/components/UserManagementList";
import { StudentReviewList } from "@/features/admin/components/StudentReviewList";
import { useAdminActions } from "@/features/admin/useAdminActions";
import { useAuth } from "@/features/auth/AuthProvider";
import { AnnouncementConfig } from "@/features/web-config/components/AnnouncementConfig";
import { CategoryConfig } from "@/features/web-config/components/CategoryConfig";
import { ContactConfig } from "@/features/web-config/components/ContactConfig";
import { DonationMessageList } from "@/features/web-config/components/DonationMessageList";
import { FaqConfig } from "@/features/web-config/components/FaqConfig";
import { HeroCarouselConfig } from "@/features/web-config/components/HeroCarouselConfig";
import { MarqueeConfig } from "@/features/web-config/components/MarqueeConfig";
import { TermsConfig } from "@/features/web-config/components/TermsConfig";

type AdminTab = "users" | "account-appeals" | "campaign-appeals" | "students" | "campaigns" | "disbursements" | "reports" | "web-hero" | "web-announcement" | "web-marquee" | "web-categories" | "web-faq" | "web-terms" | "web-contact" | "web-messages" | "audit";

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = !authLoading && user?.role === "admin";
  const { stats, perform, reloadStats } = useAdminActions(isAdmin);
  const [tab, setTab] = useState<AdminTab>("students");

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.replace("/");
    }
  }, [authLoading, isAdmin, router]);

  if (!isAdmin || !user) {
    return <PanelSkeleton />;
  }

  const items: PanelEntry<AdminTab>[] = [
    { value: "users", label: "Kelola Pengguna", icon: Users },
    {
      label: "Banding Suspend",
      icon: Scale,
      items: [
        { value: "account-appeals", label: "Akun", title: "Banding Suspend Akun", count: stats?.pending_appeals },
        { value: "campaign-appeals", label: "Kampanye", title: "Banding Suspend Kampanye", count: stats?.pending_campaign_appeals },
      ],
    },
    { value: "students", label: "Verifikasi Mahasiswa", icon: GraduationCap, count: stats?.pending_students },
    { value: "campaigns", label: "Moderasi Kampanye", icon: Megaphone, count: stats?.pending_campaigns },
    { value: "disbursements", label: "Pencairan Dana", icon: Banknote, count: stats?.pending_disbursements },
    { value: "reports", label: "Laporan", icon: Flag, count: stats?.open_reports },
    {
      label: "Konfigurasi Web",
      icon: PanelsTopLeft,
      items: [
        { value: "web-hero", label: "Hero Carousel" },
        { value: "web-announcement", label: "Pengumuman" },
        { value: "web-marquee", label: "Marquee Donasi" },
        { value: "web-categories", label: "Kategori", title: "Kategori Kampanye" },
        { value: "web-faq", label: "FAQ" },
        { value: "web-terms", label: "Syarat & Ketentuan" },
        { value: "web-contact", label: "Kontak" },
        { value: "web-messages", label: "Pesan Donasi", title: "Moderasi Pesan Donasi" },
      ],
    },
    { value: "audit", label: "Audit Log", icon: ScrollText },
  ];

  const active = items.flatMap((item) => ("items" in item ? item.items : [item])).find((item) => item.value === tab);

  return (
    <PanelLayout
      user={user}
      label="Kelola Platform"
      items={items}
      value={tab}
      onChange={setTab}
      title="Admin Panel Urunan"
      description="Kelola pengguna dan banding suspend, verifikasi mahasiswa, moderasi kampanye, pencairan dana, konfigurasi web, dan audit log."
      art={<ReviewArt />}
      headerClassName="bg-accent"
    >
      {stats && <StatsGrid stats={stats} />}

      <PanelCard title={active?.title ?? active?.label ?? ""} className="mt-6">
        {tab === "users" && <UserManagementList perform={perform} currentUserId={user.id} />}
        {tab === "account-appeals" && <AppealList kind="account" perform={perform} />}
        {tab === "campaign-appeals" && <AppealList kind="campaign" perform={perform} />}
        {tab === "students" && <StudentReviewList perform={perform} />}
        {tab === "campaigns" && <CampaignModerationList perform={perform} onStatsChanged={reloadStats} />}
        {tab === "disbursements" && <DisbursementList perform={perform} />}
        {tab === "reports" && <ReportList perform={perform} />}
        {tab === "web-hero" && <HeroCarouselConfig perform={perform} />}
        {tab === "web-announcement" && <AnnouncementConfig />}
        {tab === "web-marquee" && <MarqueeConfig />}
        {tab === "web-categories" && <CategoryConfig />}
        {tab === "web-faq" && <FaqConfig />}
        {tab === "web-terms" && <TermsConfig />}
        {tab === "web-contact" && <ContactConfig />}
        {tab === "web-messages" && <DonationMessageList />}
        {tab === "audit" && <AuditLogList />}
      </PanelCard>
    </PanelLayout>
  );
}
