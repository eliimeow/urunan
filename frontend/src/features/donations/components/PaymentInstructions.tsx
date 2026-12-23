import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Donation } from "@/types";
import { paymentGuide } from "../payment-guides";
import { CopyButton } from "./CopyButton";
import { PaymentDeadline } from "./PaymentDeadline";

const STEP_TONES = ["bg-main", "bg-info", "bg-highlight"];

/** Cara membayar donasi yang masih menunggu: kode bayar, QR, atau tautan ke halaman Midtrans. */
export function PaymentInstructions({ donation }: { donation: Donation }) {
  const { payment_instruction: instruction, snap_redirect_url: payUrl, expired_at: expiredAt } = donation;
  const guide = instruction && paymentGuide(instruction);
  const payable = instruction?.code || instruction?.qr_url;

  return (
    <Card className="gap-0 overflow-clip py-0">
      {expiredAt && <PaymentDeadline createdAt={donation.created_at} expiredAt={expiredAt} />}

      <CardContent className="space-y-6 py-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl">{guide ? `Bayar dengan ${guide.method.name}` : "Selesaikan pembayaran"}</h2>
          {guide && <img src={guide.method.logo} alt="" className="theme-light box-content h-7 w-auto max-w-24 shrink-0 rounded-base bg-secondary-background p-1" />}
        </div>

        {instruction?.qr_url && <QrCode url={instruction.qr_url} />}
        {instruction?.biller_code && <PaymentCode label="Kode perusahaan" value={instruction.biller_code} />}
        {instruction?.code && guide && <PaymentCode label={guide.codeLabel} value={instruction.code} />}
        {!payable && payUrl && (
          <a href={payUrl} className={cn(buttonVariants({ size: "lg" }), "h-auto w-full py-3 whitespace-normal")}>
            Bayar di Halaman Midtrans <ExternalLink aria-hidden="true" />
          </a>
        )}
        {!payable && !payUrl && (
          <Alert tone="error" title="Petunjuk pembayaran tidak tersedia" className="mt-0">
            Batalkan donasi ini, lalu buat donasi baru.
          </Alert>
        )}

        {guide && (
          <div>
            <h3 className="text-lg">Cara membayar</h3>
            <ol className="mt-4 space-y-4">
              {guide.steps.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-8 shrink-0 -rotate-6 items-center justify-center rounded-base border-2 border-border font-heading",
                      STEP_TONES[i]
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 pt-1">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PaymentCode({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-base border-2 border-border bg-background p-4">
      <p className="text-sm">{label}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        {/* Kode panjang dikelompokkan empat-empat agar mudah dibaca; yang disalin tetap tanpa spasi */}
        <p className="min-w-0 text-2xl font-heading wrap-anywhere tabular-nums sm:text-3xl">
          {value.length > 6 ? value.replace(/(.{4})(?=.)/g, "$1 ") : value}
        </p>
        <CopyButton value={value} label={label} />
      </div>
    </div>
  );
}

function QrCode({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <Alert tone="error" title="Kode QR gagal dimuat" className="mt-0">
        Periksa koneksi Anda, lalu coba lagi.
        <Button variant="neutral" size="xs" onClick={() => setFailed(false)} className="mt-2">
          Coba lagi
        </Button>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 rounded-base border-2 border-border bg-info bg-grid p-5">
      <img
        src={url}
        alt="Kode QRIS untuk membayar donasi ini"
        onError={() => setFailed(true)}
        className="aspect-square w-full max-w-72 rounded-base border-4 border-border bg-secondary-background p-2 shadow-shadow"
      />
      <a href={url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "neutral" })}>
        Buka Gambar QR <ExternalLink aria-hidden="true" />
      </a>
    </div>
  );
}
