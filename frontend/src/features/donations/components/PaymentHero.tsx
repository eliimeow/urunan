import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Sparkle, Starburst } from "@/components/common/Decor";
import { CoinJar, PiggyBank } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import type { Donation } from "@/types";
import { PaymentProgress } from "./PaymentProgress";

const HEADINGS: Record<Donation["status"], { title: string; message: string; tone: string }> = {
  pending: { title: "Tinggal selangkah lagi!", message: "Selesaikan pembayaran agar donasi Anda sampai.", tone: "bg-warning" },
  paid: { title: "Donasi berhasil!", message: "Terima kasih, kebaikan Anda sudah diterima.", tone: "bg-main" },
  failed: { title: "Pembayaran gagal", message: "Donasi ini tidak tercatat. Silakan coba donasi lagi.", tone: "bg-danger" },
  expired: { title: "Pembayaran kedaluwarsa", message: "Batas waktunya sudah lewat. Silakan donasi ulang.", tone: "bg-danger" },
  cancelled: { title: "Donasi dibatalkan", message: "Tagihannya sudah ditutup dan tidak bisa dibayar.", tone: "bg-danger" },
  refunded: { title: "Dana dikembalikan", message: "Dana donasi ini sudah dikembalikan.", tone: "bg-info" },
};

/** Kepala halaman pembayaran: status donasi, nominal, dan progresnya. */
export function PaymentHero({ donation }: { donation: Donation }) {
  const { title, message, tone } = HEADINGS[donation.status];
  const hopeful = donation.status === "pending" || donation.status === "paid";

  return (
    // String biasa: `cn()` membuang `bg-grid` bila digabung dengan warna latar
    <section className={`relative isolate overflow-clip border-b-4 border-border bg-grid ${tone}`}>
      <div aria-hidden="true" className="absolute -top-16 -left-20 -z-10 hidden decor-parallax min-[1400px]:block">
        <Starburst className="size-64 decor-spin text-highlight" />
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-6 pb-10">
        <Reveal from="left" step={0}>
          <Link href="/dashboard" className={buttonVariants({ variant: "neutral", size: "sm" })}>
            <ArrowLeft aria-hidden="true" /> Riwayat donasi
          </Link>
        </Reveal>

        {/* Gambarnya berdiri di atas kartu progres */}
        <div className="mt-6 flex items-end justify-between gap-4">
          <Reveal from="left" step={1} className="min-w-0 pb-6 md:pb-8">
            <div aria-live="polite">
              <h1 className="text-2xl leading-tight tracking-tight text-balance sm:text-3xl md:text-5xl">{title}</h1>
              <p className="mt-2 md:text-lg">{message}</p>
            </div>
            <p className="mt-4 text-2xl font-heading wrap-anywhere min-[375px]:text-3xl tabular-nums md:text-5xl">{formatRupiah(donation.amount)}</p>
            {donation.status === "paid" && donation.refunded_amount > 0 && (
              <p className="mt-2">Sebagian donasi, {formatRupiah(donation.refunded_amount)}, sudah dikembalikan.</p>
            )}
          </Reveal>
          <Reveal from="scale" step={2} className="relative w-20 shrink-0 sm:w-40 md:mr-10 md:w-56">
            <Sparkle className="absolute -top-4 -left-8 hidden size-10 decor-twinkle text-highlight md:block" />
            {hopeful ? <PiggyBank /> : <CoinJar level={0} dropKey={0} className="mx-auto max-w-40" />}
          </Reveal>
        </div>

        <Reveal step={3}>
          <Card>
            <CardContent className="px-2 sm:px-6">
              <PaymentProgress status={donation.status} />
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </section>
  );
}
