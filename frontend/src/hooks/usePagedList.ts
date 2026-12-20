import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/lib/errors";
import type { Page } from "@/types";

export type PagedListState<T> = ReturnType<typeof usePagedList<T>>;

/** Memuat satu halaman daftar. `fetchPage` harus stabil, misalnya fungsi dari api.ts. */
export function usePagedList<T>(fetchPage: (page: number) => Promise<Page<T>>) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    // Abaikan respons lama bila halaman sudah berganti sebelum selesai dimuat
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const result = await fetchPage(page);
      if (request !== latestRequest.current) return;
      // Halaman terakhir menghilang setelah baris terakhirnya dihapus atau pindah tab; mundur alih-alih tampil kosong
      if (page > result.meta.last_page) {
        setPage(result.meta.last_page);
        return;
      }
      setData(result);
      setError(null);
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(getErrorMessage(err, "Gagal memuat data."));
    }
    setLoading(false);
  }, [fetchPage, page]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items: data?.items ?? [], meta: data?.meta ?? null, loading, error, setPage, reload };
}
