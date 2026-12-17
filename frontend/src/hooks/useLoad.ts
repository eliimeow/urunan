import { useCallback, useEffect, useState } from "react";
import { ApiError, getErrorMessage } from "@/lib/errors";

/** Memuat data satu halaman. `fetchData` harus stabil. Data yang tidak ada (404) bukan error. */
export function useLoad<T>(fetchData: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchData());
    } catch (err) {
      setData(null);
      if (!(err instanceof ApiError && err.status === 404)) {
        setError(getErrorMessage(err, "Silakan coba lagi."));
      }
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload };
}
