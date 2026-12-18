import { CircleCheck, CircleX, Clock } from "lucide-react";
import { Reveal } from "@/components/common/Reveal";
import { StatCard } from "@/components/common/StatCard";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { formatRupiah } from "@/lib/format";
import type { DisbursementSummary } from "@/types";
import type { DisbursementFilter } from "../utils";

interface DisbursementSummaryCardsProps {
  /** Null selama belum dimuat; angkanya belum tampil tetapi filternya sudah bisa dipakai. */
  summary: DisbursementSummary | null;
  filter: DisbursementFilter;
  onFilterChange: (filter: DisbursementFilter) => void;
}

/** Total nominal per status dan tab untuk menyaring daftarnya. */
export function DisbursementSummaryCards({ summary, filter, onFilterChange }: DisbursementSummaryCardsProps) {
  const amount = (status: keyof DisbursementSummary) => (summary ? formatRupiah(summary[status].amount) : "…");
  const withCount = (label: string, count: number | undefined) => (count === undefined ? label : `${label} (${count})`);

  const tabs: TabItem<DisbursementFilter>[] = [
    {
      value: "all",
      label: withCount("Semua", summary ? summary.pending.count + summary.processed.count + summary.failed.count : undefined),
    },
    { value: "pending", label: withCount("Menunggu", summary?.pending.count) },
    { value: "processed", label: withCount("Dicairkan", summary?.processed.count) },
    { value: "failed", label: withCount("Gagal", summary?.failed.count) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Sudah Dicairkan" value={amount("processed")} icon={CircleCheck} className="bg-main" />
        <StatCard label="Menunggu Diproses" value={amount("pending")} icon={Clock} className="bg-warning" />
        <StatCard label="Gagal" value={amount("failed")} icon={CircleX} className="bg-danger" />
      </div>
      <Reveal from="left">
        <Tabs items={tabs} value={filter} onChange={onFilterChange} />
      </Reveal>
    </div>
  );
}
