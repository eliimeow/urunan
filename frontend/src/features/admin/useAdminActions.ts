import { useCallback, useEffect, useState } from "react";
import { runAction } from "@/lib/run-action";
import type { AdminStats } from "@/types";
import { getStats } from "./api";

/** Menjalankan aksi admin dan mengembalikan true bila berhasil. */
export type PerformAction = (
  action: () => Promise<unknown>,
  successMessage: string
) => Promise<boolean>;

/** Statistik dan pelaksana aksi yang dipakai bersama oleh semua tab. */
export function useAdminActions(enabled: boolean) {
  const [stats, setStats] = useState<AdminStats | null>(null);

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
    const succeeded = await runAction(async () => {
      await action();
      return { message: successMessage };
    }, "Aksi gagal diproses.");
    if (succeeded) reloadStats();
    return succeeded;
  };

  return { stats, perform, reloadStats };
}
