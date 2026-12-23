import { unstable_cache } from "next/cache";
import { ApiError } from "@/lib/errors";
import { getCampaign } from "./api";

/**
 * Kampanye untuk pratinjau tautan, dibaca server Next sebagai tamu. Disimpan sebentar karena semua pengunjung
 * dibaca dari satu alamat IP, yang jatah permintaannya terbatas di backend.
 * Null bila tidak tampil ke publik, atau bila backend tidak menjawab.
 */
export function getSharedCampaign(slug: string) {
  return unstable_cache(
    async () => {
      try {
        return (await getCampaign(slug)).campaign;
      } catch (error) {
        // Harus tersimpan sebagai null; bila dilempar, data dari sebelum kampanye disembunyikan terus dipakai
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    ["shared-campaign", slug],
    { revalidate: 60 }
  )().catch(() => null);
}
