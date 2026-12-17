import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthProvider";
import { getErrorMessage } from "@/lib/errors";
import type { Donation } from "@/types";
import { getDonation } from "./api";

const STATUS_MESSAGES: Record<Donation["status"], string> = {
  paid: "Pembayaran diterima. Terima kasih atas donasi Anda!",
  pending: "Pembayaran belum diterima.",
  failed: "Pembayaran gagal.",
  expired: "Batas waktu pembayaran sudah lewat.",
  cancelled: "Pembayaran dibatalkan.",
  refunded: "Dana sudah dikembalikan.",
};

export function useDonationStatus(orderId: string, refreshOnLoad: boolean) {
  const { token, loading: authLoading } = useAuth();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (refresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const latest = await getDonation(orderId, refresh);
        setDonation(latest);
        if (refresh) {
          toast.add({
            type: latest.status === "paid" ? "success" : "info",
            title: "Status diperbarui",
            description: STATUS_MESSAGES[latest.status],
          });
        }
      } catch (err) {
        setError(getErrorMessage(err, "Gagal memuat status donasi."));
      } finally {
        setLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    if (authLoading) return;
    if (token) {
      load(refreshOnLoad);
    } else {
      setLoading(false);
    }
  }, [authLoading, token, load, refreshOnLoad]);

  return {
    donation,
    error,
    loading: loading || authLoading,
    isLoggedIn: Boolean(token),
    refresh: () => load(true),
  };
}
