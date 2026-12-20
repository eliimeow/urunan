import { useCallback } from "react";
import { Alert } from "@/components/common/Alert";
import { ThankYouCardSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { useLoad } from "@/hooks/useLoad";
import { getThankYouCard } from "../api";
import { ThankYouCardStudio } from "./ThankYouCardStudio";

/** Memuat kartu satu donasi dari backend, yang memastikan donasinya lunas dan milik pengguna ini. */
export function ThankYouCardLoader({ orderId, enlargeable }: { orderId: string; enlargeable?: boolean }) {
  const { data: card, loading, error, reload } = useLoad(useCallback(() => getThankYouCard(orderId), [orderId]));

  if (loading) {
    return (
      <div className="mx-auto max-w-90">
        <ThankYouCardSkeleton />
      </div>
    );
  }
  if (!card) {
    return (
      <Alert tone="error" title="Kartu belum bisa ditampilkan" className="mt-0">
        {error ?? "Thank You Card hanya tersedia untuk donasi yang berhasil."}
        <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
          Coba lagi
        </Button>
      </Alert>
    );
  }

  return <ThankYouCardStudio card={card} enlargeable={enlargeable} />;
}
