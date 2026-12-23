import { useCallback, useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { LoadError } from "@/components/common/LoadError";
import { PanelCard } from "@/components/common/PanelCard";
import { ListSkeleton } from "@/components/common/skeletons";
import { useLoad } from "@/hooks/useLoad";
import { formatRupiah } from "@/lib/format";
import { runAction } from "@/lib/run-action";
import type { CampaignExpense } from "@/types";
import { deleteCampaignExpense, getFundUsage } from "../../api";
import { ExpenseForm } from "../ExpenseForm";
import { ExpenseList } from "../ExpenseList";
import { FundTotals } from "../FundTotals";

/** Mencatat dana cair dipakai untuk apa. Tampil ke publik di tab Dana halaman kampanye. */
export function ExpenseManager({ campaignId, locked }: { campaignId: number; locked: boolean }) {
  const fetchFunds = useCallback(() => getFundUsage(campaignId), [campaignId]);
  const { data: funds, loading, error, reload } = useLoad(fetchFunds);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function remove(expense: CampaignExpense) {
    const confirmed = await confirmAction({
      title: `Hapus "${expense.title}"?`,
      description: "Catatan dan notanya akan hilang dari halaman kampanye.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    setDeletingId(expense.id);
    if (await runAction(() => deleteCampaignExpense(campaignId, expense.id), "Gagal menghapus catatan.")) await reload();
    setDeletingId(null);
  }

  if (!funds && loading) return <ListSkeleton rows={3} />;
  if (error || !funds) return <LoadError message={error ?? "Kampanye ini tidak ditemukan."} onRetry={reload} />;

  const remaining = funds.disbursed - funds.used;

  return (
    <PanelCard title="Pemakaian Dana">
      <div className="space-y-6">
        <FundTotals funds={funds} />
        {locked ? (
          <p className="text-sm">Catatan dikunci selama kampanye disuspend.</p>
        ) : funds.disbursed === 0 ? (
          <p className="text-sm">Pemakaian bisa dicatat setelah ada pencairan yang diproses admin.</p>
        ) : remaining > 0 ? (
          <>
            <p>
              Belum dicatat: <span className="font-heading">{formatRupiah(remaining)}</span>
            </p>
            <ExpenseForm campaignId={campaignId} run={runAction} onSuccess={reload} remaining={remaining} />
          </>
        ) : (
          <p className="text-sm">Semua dana yang cair sudah dicatat pemakaiannya.</p>
        )}
        {funds.expenses.length > 0 ? (
          <ExpenseList expenses={funds.expenses} onDelete={locked ? undefined : remove} deletingId={deletingId} />
        ) : (
          <p className="text-sm">Belum ada pemakaian yang dicatat.</p>
        )}
      </div>
    </PanelCard>
  );
}
