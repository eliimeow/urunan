import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthProvider";
import { getErrorMessage } from "@/lib/errors";
import { getDonation, type DonationDetail } from "./api";

const POLL_MS = 10_000;

/** Satu donasi beserta status pembayarannya, yang diperiksa berkala selama masih menunggu. */
export function useDonationStatus(orderId: string) {
  const { token, loading: authLoading } = useAuth();
  const [donation, setDonation] = useState<DonationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wasPending, setWasPending] = useState(false);
  const latestRequest = useRef(0);

  // Pemeriksaan berkala dan tombol bisa berjalan bersamaan; jawaban yang lebih lama tidak boleh menimpa yang baru
  const fetchDonation = useCallback(
    async (refresh: boolean) => {
      const request = ++latestRequest.current;
      const latest = await getDonation(orderId, refresh);
      if (request === latestRequest.current) {
        setDonation(latest);
        setError(null);
      }
      return latest;
    },
    [orderId]
  );

  const load = useCallback(
    async (refresh: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const latest = await fetchDonation(refresh);
        // Status lain langsung terlihat dari kepala halamannya
        if (refresh && latest.status === "pending") {
          toast.add({ type: "info", title: "Status diperbarui", description: "Pembayaran belum diterima." });
        }
      } catch (err) {
        setError(getErrorMessage(err, "Gagal memuat status donasi."));
      } finally {
        setLoading(false);
      }
    },
    [fetchDonation]
  );

  useEffect(() => {
    if (!authLoading && token) load(false);
  }, [authLoading, token, load]);

  const pending = donation?.status === "pending";
  useEffect(() => {
    if (!pending) return;
    setWasPending(true);

    // Gagal memeriksa di latar tidak perlu mengganggu; putaran berikutnya mencoba lagi
    const check = () => {
      if (!document.hidden) fetchDonation(true).catch(() => undefined);
    };
    check();
    const timer = window.setInterval(check, POLL_MS);
    // Pengguna biasanya kembali dari aplikasi banknya
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pending, fetchDonation]);

  return { donation, error, loading, justPaid: wasPending && donation?.status === "paid", refresh: () => load(true) };
}
