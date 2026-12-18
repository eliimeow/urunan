import type { Disbursement, DisbursementSummary } from "@/types";

export type DisbursementFilter = Disbursement["status"] | "all";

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
