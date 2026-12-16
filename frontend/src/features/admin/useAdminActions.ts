import { useCallback, useEffect, useState } from "react";
import { useActionFeedback } from "@/hooks/useActionFeedback";
import type { AdminStats } from "@/types";
import { getStats } from "./api";

/** Menjalankan aksi admin dan mengembalikan true bila berhasil. */
export type PerformAction = (
  action: () => Promise<unknown>,
  successMessage: string
) => Promise<boolean>;

/** Statistik serta pesan sukses/gagal yang dipakai bersama oleh semua tab. */
export function useAdminActions(enabled: boolean) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const { message, error, run } = useActionFeedback();

  const reloadStats = useCallback(
    () =>
      getStats()
        .then(setStats)
        .catch(() => {}), // Angka lama tetap ditampilkan
    []
  );

  useEffect(() => {
    if (enabled) reloadStats();
  }, [enabled, reloadStats]);

  const perform: PerformAction = async (action, successMessage) => {
    const succeeded = await run(async () => {
      await action();
      return { message: successMessage };
    }, "Aksi gagal diproses.");
    if (succeeded) reloadStats();
    return succeeded;
  };

  return { stats, message, error, perform };
}
