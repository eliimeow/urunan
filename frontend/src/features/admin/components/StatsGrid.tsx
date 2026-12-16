import { formatRupiah } from "@/lib/format";
import type { AdminStats } from "@/types";

export function StatsGrid({ stats }: { stats: AdminStats }) {
  const items = [
    { label: "KYC Pending", value: stats.pending_students, className: "text-xl text-amber-600" },
    { label: "Kampanye Review", value: stats.pending_campaigns, className: "text-xl text-amber-600" },
    { label: "Kampanye Aktif", value: stats.active_campaigns, className: "text-xl text-emerald-700" },
    { label: "Pencairan Pending", value: stats.pending_disbursements, className: "text-xl text-blue-600" },
    { label: "Laporan Terbuka", value: stats.open_reports, className: "text-xl text-rose-600" },
    {
      label: "Total Donasi Paid",
      value: formatRupiah(stats.total_donations_paid),
      className: "text-base text-emerald-700",
    },
  ];

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] text-slate-500">{item.label}</p>
          <p className={`mt-1 font-extrabold ${item.className}`}>{item.value}</p>
        </div>
      ))}
    </div>
  );
}
