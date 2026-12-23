import { Bell, Bookmark, Gift, GraduationCap, HandHeart, Megaphone, Settings, Wallet } from "lucide-react";
import type { PanelEntry } from "@/components/layout/PanelLayout";
import { historyStatus } from "@/features/campaigns/utils";
import type { Campaign, User } from "@/types";

const TABS = ["donations", "saved", "cards", "notifications", "kyc", "campaigns", "history", "withdrawals", "activity", "privacy", "account"] as const;

/** Tab yang hanya berguna bagi penggalang dana. */
const CAMPAIGNER_TABS: DashboardTab[] = ["campaigns", "history", "withdrawals"];

type DashboardTab = (typeof TABS)[number];
type DashboardNavValue = DashboardTab | `campaign-${number}`;

export function canManageCampaigns(user: User): boolean {
  return user.role === "student" || user.role === "admin";
}

/** Tab dari `?tab=` di URL; nilai yang tidak dikenal atau tidak boleh dibuka kembali ke tab pertama. */
export function parseDashboardTab(value: string | null, user: User | null): DashboardTab {
  const tab = TABS.find((item) => item === value) ?? "donations";
  return CAMPAIGNER_TABS.includes(tab) && (!user || !canManageCampaigns(user)) ? "donations" : tab;
}

export function dashboardHref(value: DashboardNavValue): string {
  return value.startsWith("campaign-") ? `/dashboard/campaigns/${value.slice("campaign-".length)}` : `/dashboard?tab=${value}`;
}

/** Menu sidebar dashboard; tiap kampanye yang belum masuk riwayat menjadi submenu. */
export function dashboardItems(user: User, campaigns: Pick<Campaign, "id" | "title" | "status" | "active_suspension">[]): PanelEntry<DashboardNavValue>[] {
  const items: PanelEntry<DashboardNavValue>[] = [
    { value: "donations", label: "Riwayat Donasi", icon: HandHeart },
    { value: "saved", label: "Kampanye Tersimpan", icon: Bookmark },
    { value: "cards", label: "Thank You Card", icon: Gift },
    { value: "notifications", label: "Notifikasi", icon: Bell },
    { value: "kyc", label: "Verifikasi Mahasiswa", icon: GraduationCap },
  ];
  if (canManageCampaigns(user)) {
    items.push({
      label: "Kampanye",
      icon: Megaphone,
      items: [
        { value: "campaigns", label: "Kampanye Saya" },
        ...campaigns
          .filter((campaign) => historyStatus(campaign) === null)
          .map((campaign) => ({ value: `campaign-${campaign.id}` as const, label: campaign.title })),
        // Angkanya suspend sementara, karena masih bisa diajukan banding
        {
          value: "history",
          label: "Riwayat Kampanye",
          count: campaigns.filter((campaign) => historyStatus(campaign) === "suspended").length,
        },
      ],
    });
    items.push({ value: "withdrawals", label: "Riwayat Penarikan", icon: Wallet });
  }
  items.push({
    label: "Pengaturan",
    icon: Settings,
    items: [
      { value: "activity", label: "Aktivitas" },
      { value: "privacy", label: "Privasi" },
      { value: "account", label: "Akun" },
    ],
  });
  return items;
}
