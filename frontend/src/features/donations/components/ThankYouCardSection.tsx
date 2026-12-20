import { Reveal } from "@/components/common/Reveal";
import { Card, CardContent } from "@/components/ui/card";
import { ThankYouCardLoader } from "./ThankYouCardLoader";

/** Apresiasi di halaman transaksi begitu pembayarannya dipastikan berhasil. */
export function ThankYouCardSection({ orderId }: { orderId: string }) {
  return (
    <Reveal className="mb-8">
      <Card>
        <CardContent>
          <h2 className="text-2xl">Terima kasih, kebaikan Anda sudah sampai!</h2>
          <p className="mt-2 mb-6 text-sm">Kartu ini untuk Anda. Simpan, bagikan, atau buka lagi kapan saja dari dashboard.</p>
          <ThankYouCardLoader orderId={orderId} enlargeable />
        </CardContent>
      </Card>
    </Reveal>
  );
}
