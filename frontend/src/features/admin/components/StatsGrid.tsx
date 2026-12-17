import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminStats } from "@/types";

export function StatsGrid({ stats }: { stats: AdminStats }) {
  const items = [
    { label: "KYC Pending", value: stats.pending_students, className: "bg-warning" },
    { label: "Kampanye Review", value: stats.pending_campaigns, className: "bg-warning" },
    { label: "Kampanye Aktif", value: stats.active_campaigns, className: "bg-main" },
    { label: "Pencairan Pending", value: stats.pending_disbursements, className: "bg-info" },
    { label: "Laporan Terbuka", value: stats.open_reports, className: "bg-danger" },
    { label: "Total Donasi Paid", value: formatRupiah(stats.total_donations_paid), className: "bg-main" },
  ];

  return (
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <Card key={item.label} size="sm" className={cn("justify-between gap-1 px-4", item.className)}>
          <p className="text-sm">{item.label}</p>
          <p className="text-xl font-heading">{item.value}</p>
        </Card>
      ))}
    </div>
  );
}
