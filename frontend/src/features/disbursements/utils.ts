import type { ListTab } from "@/components/common/ListTabs";
import type { Disbursement, DisbursementSummary } from "@/types";

const EMPTY_STATUS = "Tidak ada penarikan dengan status ini.";

/** Tab per status dengan jumlahnya. `summary` null selama belum dimuat; tabnya sudah bisa dipakai. */
export function disbursementTabs(summary: DisbursementSummary | null, emptyAll: string): ListTab[] {
  const label = (text: string, count: number | undefined) => (count === undefined ? text : `${text} (${count})`);
  const total = summary ? summary.pending.count + summary.processed.count + summary.failed.count : undefined;

  return [
    { value: "all", label: label("Semua", total), statuses: "", empty: emptyAll },
    { value: "pending", label: label("Menunggu", summary?.pending.count), statuses: "pending", empty: EMPTY_STATUS },
    { value: "processed", label: label("Dicairkan", summary?.processed.count), statuses: "processed", empty: EMPTY_STATUS },
    { value: "failed", label: label("Gagal", summary?.failed.count), statuses: "failed", empty: EMPTY_STATUS },
  ];
}

export function summarizeDisbursements(disbursements: Disbursement[]): DisbursementSummary {
  const summary: DisbursementSummary = {
    pending: { count: 0, amount: 0 },
    processed: { count: 0, amount: 0 },
    failed: { count: 0, amount: 0 },
  };
  for (const { status, amount } of disbursements) {
    summary[status].count += 1;
    summary[status].amount += amount;
  }
  return summary;
}
