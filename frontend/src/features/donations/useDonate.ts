import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, getErrorMessage } from "@/lib/errors";
import type { Campaign } from "@/types";
import { donate, type DonateInput } from "./api";

/** Alur donasi: buat tagihan, lalu pindah ke halaman pembayarannya. */
export function useDonate(campaign: Campaign, onBlocked: () => void) {
  const router = useRouter();
  const [donating, setDonating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(input: DonateInput) {
    setError(null);
    setDonating(true);

    try {
      const donation = await donate(campaign.id, input);
      // Tombolnya dibiarkan memuat sampai halaman berganti, supaya tidak bisa ditekan dua kali
      router.push(`/donations/${donation.order_id}`);
    } catch (err) {
      setDonating(false);
      if (err instanceof ApiError && err.status === 409) onBlocked();
      else setError(getErrorMessage(err, "Gagal memproses donasi."));
    }
  }

  return { submit, donating, error, setError };
}
