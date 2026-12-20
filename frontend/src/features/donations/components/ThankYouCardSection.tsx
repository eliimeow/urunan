import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/common/Reveal";
import { ThankYouCardSkeleton } from "@/components/common/skeletons";
import { Card, CardContent } from "@/components/ui/card";
import { ThankYouCardLoader } from "./ThankYouCardLoader";

/** Memberi waktu bar progres di kepala halaman terisi penuh dulu. */
const CELEBRATE_AFTER_MS = 1500;

interface ThankYouCardSectionProps {
  orderId: string;
  /** Pembayarannya baru saja diterima selagi halaman ini terbuka: gulir ke kartunya sebelum ditampilkan. */
  justPaid: boolean;
}

/** Apresiasi di halaman transaksi begitu pembayarannya dipastikan berhasil. */
export function ThankYouCardSection({ orderId, justPaid }: ThankYouCardSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(!justPaid);

  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => {
      ref.current?.scrollIntoView({ block: "start" });
      setReady(true);
    }, CELEBRATE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);

  return (
    <div ref={ref} className="scroll-mt-24">
      <Reveal>
        <Card>
          <CardContent>
            <h2 className="text-2xl">Terima kasih, kebaikan Anda sudah sampai!</h2>
            <p className="mt-2 mb-6 text-sm">Kartu ini untuk Anda. Simpan, bagikan, atau buka lagi kapan saja dari dashboard.</p>
            {ready ? (
              <ThankYouCardLoader orderId={orderId} enlargeable />
            ) : (
              <div className="mx-auto max-w-90">
                <ThankYouCardSkeleton />
              </div>
            )}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
