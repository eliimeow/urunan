import { useCallback } from "react";
import { EmptyNote } from "@/components/common/EmptyNote";
import { LoadError } from "@/components/common/LoadError";
import { Reveal } from "@/components/common/Reveal";
import { ListSkeleton } from "@/components/common/skeletons";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatRupiah } from "@/lib/format";
import { getFundUsage } from "../api";
import { ExpenseList } from "./ExpenseList";
import { FundTotals } from "./FundTotals";

/** Dana kampanye dipakai untuk apa, untuk publik. */
export function FundUsagePanel({ campaignId }: { campaignId: number }) {
  const fetchFunds = useCallback(() => getFundUsage(campaignId), [campaignId]);
  const { data: funds, loading, error, reload } = useLoad(fetchFunds);

  if (loading) return <ListSkeleton rows={3} />;
  if (error || !funds) return <LoadError message={error ?? "Kampanye ini tidak tersedia lagi."} onRetry={reload} />;

  return (
    <Reveal className="space-y-8">
      <FundTotals funds={funds} />
      {funds.disbursed === 0 ? (
        <EmptyNote>Belum ada dana yang dicairkan. Pemakaiannya akan tampil di sini.</EmptyNote>
      ) : (
        <>
          <section>
            <h3 className="mb-3 text-lg">Dipakai untuk</h3>
            {funds.expenses.length > 0 ? (
              <ExpenseList expenses={funds.expenses} />
            ) : (
              <p className="text-sm">Penggalang dana belum mencatat pemakaian dana.</p>
            )}
          </section>
          <section>
            <h3 className="mb-3 text-lg">Pencairan dana</h3>
            <ul className="divide-y-2 divide-border rounded-base border-2 border-border bg-background">
              {funds.disbursements.map((disbursement) => (
                <li key={disbursement.id} className="flex flex-wrap justify-between gap-x-4 px-3 py-2">
                  <span className="text-sm">{formatDate(disbursement.processed_at)}</span>
                  <span className="font-heading">{formatRupiah(disbursement.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
          <p className="text-xs">Pencairan diproses admin. Pemakaiannya dicatat sendiri oleh penggalang dana.</p>
        </>
      )}
    </Reveal>
  );
}
