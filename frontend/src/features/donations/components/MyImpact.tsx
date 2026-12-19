import Link from "next/link";
import type { ComponentProps } from "react";
import { Alert } from "@/components/common/Alert";
import { Sparkle } from "@/components/common/Decor";
import { ImpactArt, ThankYouLetter } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCountUp } from "@/hooks/useCountUp";
import { useLoad } from "@/hooks/useLoad";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { DonationImpact } from "@/types";
import { getMyImpact } from "../api";

interface ImpactStat {
  key: keyof DonationImpact;
  label: string;
  note: string;
  art: ComponentProps<typeof ImpactArt>["name"];
  format: (value: number) => string;
}

const STATS: ImpactStat[] = [
  { key: "total_donated", label: "Total Donasi", note: "Kebaikan yang sudah Anda bagikan.", art: "total", format: formatRupiah },
  { key: "campaigns_count", label: "Kampanye yang Dibantu", note: "Cerita yang ikut Anda kuatkan.", art: "campaigns", format: formatNumber },
  { key: "donations_count", label: "Total Transaksi Donasi", note: "Kali Anda memilih untuk peduli.", art: "donations", format: formatNumber },
];

// Mengikuti lebar kartu, bukan layar, karena sidebar bisa dibuka-tutup
const GRID_CLASS = "mt-6 grid gap-4 @min-[40rem]:grid-cols-3";

/** Ucapan terima kasih di atas riwayat donasi, dengan angka dari donasi lunas milik pengguna. */
export function MyImpact({ name }: { name: string }) {
  const { data: impact, error, reload } = useLoad(getMyImpact);
  const isNew = impact?.donations_count === 0;

  return (
    <section aria-labelledby="my-impact" className="group/impact mt-6">
      <Reveal>
        <Card className="overflow-clip py-0">
          <div className="@container bg-highlight/20 p-5 sm:p-6">
            <div className="flex items-center gap-6">
              <div className="min-w-0 flex-1">
                <p className="text-sm break-words">
                  <strong className="font-heading">Dampak Kontribusiku</strong> • untuk {name}
                </p>
                <h2 id="my-impact" className="mt-2 text-2xl sm:text-3xl">
                  {isNew ? "Kebaikan pertama Anda dinanti." : "Setiap kebaikan Anda berarti."}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed">
                  {isNew
                    ? "Belum ada donasi yang berhasil. Saat Anda mulai membantu, jejak kebaikan Anda akan tersimpan di sini."
                    : "Terima kasih telah menjadi bagian dari perubahan. Setiap kontribusi Anda membantu membawa harapan bagi mereka yang membutuhkan."}
                </p>
                {isNew && (
                  <Link href="/" className={buttonVariants({ className: "mt-4" })}>
                    Jelajahi Kampanye
                  </Link>
                )}
              </div>
              <div aria-hidden="true" className="relative hidden w-36 shrink-0 @min-[32rem]:block">
                <ThankYouLetter className="w-full" />
                <Sparkle className="absolute -top-1 -left-3 size-6 decor-twinkle text-warning" />
              </div>
            </div>

            {error ? (
              <Alert tone="error" title="Gagal memuat dampak donasi">
                {error}
                <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
                  Coba lagi
                </Button>
              </Alert>
            ) : !impact ? (
              <div role="status" aria-busy="true" aria-label="Memuat dampak donasi" className={GRID_CLASS}>
                {STATS.map(({ key }) => (
                  <Skeleton key={key} className="h-28 @min-[40rem]:h-44" />
                ))}
              </div>
            ) : (
              !isNew && (
                <dl className={GRID_CLASS}>
                  {STATS.map(({ key, ...stat }) => (
                    <Stat key={key} {...stat} value={impact[key]} />
                  ))}
                </dl>
              )
            )}
          </div>
        </Card>
      </Reveal>
    </section>
  );
}

function Stat({ label, note, art, format, value }: Omit<ImpactStat, "key"> & { value: number }) {
  const counter = useCountUp<HTMLSpanElement>(value);

  return (
    <Reveal className="grid min-w-0 grid-cols-1">
      <div className="group flex items-center gap-3 rounded-base border-2 border-border bg-secondary-background p-3 transition-[translate,box-shadow] duration-500 ease-out hover:-translate-y-1 hover:shadow-shadow motion-reduce:transition-none motion-reduce:hover:translate-y-0 @min-[18rem]:gap-4 @min-[18rem]:p-4 @min-[40rem]:flex-col @min-[40rem]:items-start">
        <ImpactArt
          name={art}
          className="size-10 transition-transform duration-500 ease-out group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:rotate-0 @min-[18rem]:size-12"
        />
        <div className="flex min-w-0 flex-col">
          <dt className="text-sm">{label}</dt>
          <dd className="text-lg font-heading break-words tabular-nums @min-[18rem]:text-xl @min-[52rem]:text-2xl">
            {/* Pembaca layar langsung mendapat angka akhirnya */}
            <span ref={counter.ref} aria-hidden="true">
              {format(counter.value)}
            </span>
            <span className="sr-only">{format(value)}</span>
          </dd>
          <dd className="mt-1 text-xs">{note}</dd>
        </div>
      </div>
    </Reveal>
  );
}
