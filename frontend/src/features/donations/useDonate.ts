import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { getErrorMessage } from "@/lib/errors";
import type { Campaign } from "@/types";
import { donate, type DonateInput } from "./api";
import { openSnapPopup } from "./midtrans-snap";

/** Alur donasi: wajib login, buat transaksi, popup Snap, lalu halaman redirect sebagai cadangan. */
export function useDonate(campaign: Campaign) {
  const router = useRouter();
  const { user, token, loading: authLoading } = useAuth();
  const [donating, setDonating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(input: DonateInput) {
    if (!user || !token) {
      router.push(`/login?next=/campaigns/${campaign.slug}/donate`);
      return;
    }

    setError(null);
    setDonating(true);

    try {
      const payment = await donate(campaign.id, input);
      const statusUrl = `/donations/${payment.donation.order_id}`;
      const goToStatus = () => router.push(statusUrl);

      const opened = await openSnapPopup(payment, {
        onSuccess: () => router.push(`${statusUrl}?refresh=1`),
        onPending: goToStatus,
        onError: goToStatus,
        onClose: goToStatus,
      });
      if (opened) return;

      if (payment.snap_redirect_url) {
        window.location.href = payment.snap_redirect_url;
      } else {
        goToStatus();
      }
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memproses donasi."));
    } finally {
      setDonating(false);
    }
  }

  return { submit, donating, error, setError, isLoggedIn: Boolean(user), authLoading };
}
