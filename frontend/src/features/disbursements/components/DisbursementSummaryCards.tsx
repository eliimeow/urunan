import { CircleCheck, CircleX, Clock } from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
import { formatRupiah } from "@/lib/format";
import type { DisbursementSummary } from "@/types";

/** Total nominal per status. `summary` null selama belum dimuat. */
export function DisbursementSummaryCards({ summary }: { summary: DisbursementSummary | null }) {
  const amount = (status: keyof DisbursementSummary) => (summary ? formatRupiah(summary[status].amount) : "…");

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard label="Sudah Dicairkan" value={amount("processed")} icon={CircleCheck} className="bg-main" />
      <StatCard label="Menunggu Diproses" value={amount("pending")} icon={Clock} className="bg-warning" />
      <StatCard label="Gagal" value={amount("failed")} icon={CircleX} className="bg-danger" />
    </div>
  );
}
