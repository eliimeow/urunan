import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/features/auth/AuthProvider";
import { getErrorMessage } from "@/lib/errors";
import type { Donation } from "@/types";
import { getDonation } from "./api";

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
        setDonation(await getDonation(orderId, refresh));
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
