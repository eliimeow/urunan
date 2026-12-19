import { Banknote, ClipboardCheck, Flag, GraduationCap, HandCoins, Megaphone } from "lucide-react";
import { StatCard, type StatCardProps } from "@/components/common/StatCard";
import { formatRupiah } from "@/lib/format";
import type { AdminStats } from "@/types";

export function StatsGrid({ stats }: { stats: AdminStats }) {
  const items: StatCardProps[] = [
    { label: "KYC Pending", value: stats.pending_students, icon: GraduationCap, className: "bg-warning" },
    { label: "Kampanye Review", value: stats.pending_campaigns, icon: ClipboardCheck, className: "bg-accent" },
    { label: "Kampanye Aktif", value: stats.active_campaigns, icon: Megaphone, className: "bg-main" },
    { label: "Pencairan Pending", value: stats.pending_disbursements, icon: Banknote, className: "bg-info" },
    { label: "Laporan Terbuka", value: stats.open_reports, icon: Flag, className: "bg-danger" },
    { label: "Total Donasi Paid", value: formatRupiah(stats.total_donations_paid), icon: HandCoins, className: "bg-secondary-background" },
  ];

  return (
    // Dua kartu terakhir selebar grid sampai layar lebar, karena total donasi tidak muat di setengahnya
    <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 max-lg:[&>:nth-last-child(-n+2)]:col-span-2">
      {items.map((item) => (
        <StatCard key={item.label} {...item} />
      ))}
    </div>
  );
}
