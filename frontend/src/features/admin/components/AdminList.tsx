import type { ReactNode } from "react";
import { Pagination } from "@/components/ui/Pagination";
import type { useAdminList } from "../useAdminList";

interface AdminListProps<T> {
  list: ReturnType<typeof useAdminList<T>>;
  emptyText: string;
  className?: string;
  renderItem: (item: T) => ReactNode;
}

/** Kerangka daftar admin: status memuat, gagal, kosong, dan navigasi halaman. */
export function AdminList<T>({ list, emptyText, className = "space-y-3", renderItem }: AdminListProps<T>) {
  const { items, meta, loading, error, setPage } = list;

  return (
    <>
      {error && <p className="mb-3 text-sm font-medium text-rose-600">{error}</p>}
      {items.length === 0 && !error && (
        <p className="text-sm text-slate-500">{loading ? "Memuat data..." : emptyText}</p>
      )}
      <div className={className}>{items.map(renderItem)}</div>
      {meta && <Pagination meta={meta} disabled={loading} onChange={setPage} />}
    </>
  );
}
