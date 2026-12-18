import { Banknote, ClipboardCheck, Flag, GraduationCap, HandCoins, Megaphone, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminStats } from "@/types";

interface StatItem {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Tiap kartu memakai warna berbeda agar mudah dibedakan sekilas. */
  className: string;
}

export function StatsGrid({ stats }: { stats: AdminStats }) {
  const items: StatItem[] = [
    { label: "KYC Pending", value: stats.pending_students, icon: GraduationCap, className: "bg-warning" },
    { label: "Kampanye Review", value: stats.pending_campaigns, icon: ClipboardCheck, className: "bg-accent" },
    { label: "Kampanye Aktif", value: stats.active_campaigns, icon: Megaphone, className: "bg-main" },
    { label: "Pencairan Pending", value: stats.pending_disbursements, icon: Banknote, className: "bg-info" },
    { label: "Laporan Terbuka", value: stats.open_reports, icon: Flag, className: "bg-danger" },
    { label: "Total Donasi Paid", value: formatRupiah(stats.total_donations_paid), icon: HandCoins, className: "bg-secondary-background" },
  ];

  return (
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
      {items.map(({ label, value, icon: Icon, className }) => (
        <Card key={label} size="sm" className={cn("flex-row items-center justify-between gap-3 px-4", className)}>
          <div className="min-w-0">
            <p className="text-sm">{label}</p>
            <p className="text-xl font-heading">{value}</p>
          </div>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-base border-2 border-border bg-background">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        </Card>
      ))}
    </div>
  );
}
