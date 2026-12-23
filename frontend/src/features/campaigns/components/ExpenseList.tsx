import { LoadingButton } from "@/components/common/LoadingButton";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDate, formatRupiah } from "@/lib/format";
import type { CampaignExpense } from "@/types";

interface ExpenseListProps {
  expenses: CampaignExpense[];
  /** Bila diisi, tiap catatan bisa dihapus. */
  onDelete?: (expense: CampaignExpense) => void;
  deletingId?: number | null;
}

/** Daftar pemakaian dana beserta foto notanya. */
export function ExpenseList({ expenses, onDelete, deletingId = null }: ExpenseListProps) {
  return (
    <ul className="space-y-3">
      {expenses.map((expense) => {
        const receipt = resolveAssetUrl(expense.receipt);
        return (
          <li key={expense.id} className="flex items-start gap-3 rounded-base border-2 border-border bg-background p-3">
            {receipt && (
              <a
                href={receipt}
                target="_blank"
                rel="noreferrer"
                aria-label={`Buka nota ${expense.title}`}
                className="shrink-0 rounded-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <img src={receipt} alt="" className="size-14 rounded-base border-2 border-border object-cover" />
              </a>
            )}
            <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="min-w-0">
                <p className="font-heading wrap-anywhere">{expense.title}</p>
                <p className="text-xs">{formatDate(`${expense.spent_on}T00:00:00`)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-heading whitespace-nowrap">{formatRupiah(expense.amount)}</span>
                {onDelete && (
                  <LoadingButton
                    size="xs"
                    className="bg-danger"
                    aria-label={`Hapus catatan ${expense.title}`}
                    loading={deletingId === expense.id}
                    disabled={deletingId !== null}
                    onClick={() => onDelete(expense)}
                  >
                    Hapus
                  </LoadingButton>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
