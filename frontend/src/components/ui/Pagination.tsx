import type { PageMeta } from "@/types";

const BUTTON_CLASS =
  "rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

interface PaginationProps {
  meta: PageMeta;
  disabled?: boolean;
  onChange: (page: number) => void;
}

/** Tidak tampil bila hanya ada satu halaman. */
export function Pagination({ meta, disabled = false, onChange }: PaginationProps) {
  const { current_page: page, last_page: lastPage, total } = meta;
  if (lastPage <= 1) return null;

  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-500">
      <span>
        Halaman {page} dari {lastPage} ({total} data)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={disabled || page <= 1}
          onClick={() => onChange(page - 1)}
          className={BUTTON_CLASS}
        >
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={disabled || page >= lastPage}
          onClick={() => onChange(page + 1)}
          className={BUTTON_CLASS}
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
