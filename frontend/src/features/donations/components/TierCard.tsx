import { CalendarCheck, Check, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { Sparkle, Starburst } from "@/components/common/Decor";
import { ProgressBar } from "@/components/common/ProgressBar";
import { Reveal } from "@/components/common/Reveal";
import { FormSkeleton } from "@/components/common/skeletons";
import { TIER_STYLES } from "@/components/common/TierBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCountUp } from "@/hooks/useCountUp";
import { formatFullDate, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MyTier, TierKey, TierStep } from "@/types";

const TIER_DESCRIPTIONS: Record<TierKey, string> = {
  amatir: "Titik awal setiap donatur. Satu donasi kecil sudah berarti bagi yang menerimanya.",
  junior: "Kebaikan Anda mulai tumbuh. Anda sudah ikut mendorong kampanye mahasiswa maju.",
  senior: "Donatur yang bisa diandalkan. Dukungan Anda terasa di banyak langkah kampanye.",
  ahli: "Berdonasi sudah menjadi kebiasaan, dan dampaknya makin nyata.",
  ternama: "Nama yang dikenal karena kepeduliannya, penyemangat bagi donatur lain.",
  terhormat: "Dukungan besar yang membantu banyak kampanye mencapai targetnya.",
  sultan: "Murah hati luar biasa. Donasi Anda sanggup mengubah jalan sebuah kampanye.",
  filantropi: "Tingkat tertinggi, untuk mereka yang menjadikan berbagi sebagai jalan hidup.",
};

interface TierCardProps {
  data: MyTier | null;
  error: string | null;
  reload: () => void;
  hidden: boolean;
}

/** Tier milik sendiri beserta kemajuannya; tetap tampil walau disembunyikan dari publik (`hidden`). */
export function TierCard({ data, error, reload, hidden }: TierCardProps) {
  if (error) {
    return (
      <Alert tone="error" title="Tier belum bisa ditampilkan" className="mt-0">
        {error}
        <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
          Coba lagi
        </Button>
      </Alert>
    );
  }
  if (!data) return <FormSkeleton fields={1} />;

  return (
    <Card className="pt-0">
      <TierBanner tier={data.tiers[data.tier.level - 1]} count={data.tiers.length} />
      <CardContent>
        <TierProgress data={data} />
        <TierLadder data={data} />
        <p className="mt-4 text-sm">
          Tier naik otomatis dari total donasi Anda yang sudah lunas, termasuk donasi anonim. Donasi yang dikembalikan tidak
          dihitung.
        </p>
        {hidden && (
          <p className="mt-4 text-sm">
            Badge ini sedang disembunyikan dari publik. Ubah di{" "}
            <Link href="/dashboard?tab=privacy" className="text-link">
              Pengaturan Privasi
            </Link>
            .
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** Kepala kartu berwarna tier saat ini, jadi ikut berganti rupa setiap naik tier. */
function TierBanner({ tier, count }: { tier: TierStep; count: number }) {
  const { icon: Icon, className } = TIER_STYLES[tier.key];

  return (
    <div className={cn("relative isolate overflow-clip rounded-t-[3px] border-b-2 border-border", className)}>
      <div className="absolute inset-y-0 left-0 -z-10 w-1/4 bg-secondary-background/50 opacity-0 tier-shine" aria-hidden="true" />
      <div className="flex items-center gap-4 p-5">
        <span className="relative flex size-20 shrink-0 items-center justify-center">
          <Starburst className="absolute inset-0 size-full decor-spin text-warning" />
          <span className="relative flex size-12 decor-float items-center justify-center rounded-full border-2 border-border bg-secondary-background text-foreground">
            <Icon className="size-6" aria-hidden="true" />
          </span>
        </span>
        <div className="min-w-0">
          <h2 className="text-sm">
            Tier Donatur • {tier.level} dari {count}
          </h2>
          <p className="text-2xl leading-tight font-heading">{tier.name}</p>
          <p className="mt-1 text-sm text-pretty">{TIER_DESCRIPTIONS[tier.key]}</p>
          <p className="mt-2 flex items-start gap-1.5 text-sm font-heading">
            <CalendarCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {reachedLabel(tier)}
          </p>
        </div>
      </div>
      <Sparkle className="absolute top-3 right-3 hidden size-5 decor-twinkle text-warning sm:block" />
    </div>
  );
}

function TierProgress({ data: { next, total_donated, percent } }: { data: MyTier }) {
  const { ref, value } = useCountUp<HTMLElement>(total_donated);
  const total = (
    <strong ref={ref} className="text-2xl leading-tight font-heading tabular-nums">
      {formatRupiah(value)}
    </strong>
  );

  if (!next) {
    return (
      <div>
        <p className="text-sm">Total donasi Anda</p>
        {total}
        <p className="mt-1 text-sm">Anda sudah di tier tertinggi. Terima kasih atas kebaikan Anda!</p>
      </div>
    );
  }

  const { icon: NextIcon, className } = TIER_STYLES[next.key];

  return (
    <div>
      <p className="text-sm">Total donasi Anda</p>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
        {total}
        <span className="text-sm">dari {formatRupiah(next.min_amount)}</span>
      </div>
      <div className="flex items-center gap-2">
        <ProgressBar
          percent={percent}
          label={`Kemajuan menuju ${next.name}`}
          hint={`${percent}% menuju ${next.name}`}
          className="min-w-0 flex-1"
        />
        <span
          className={cn("flex size-9 shrink-0 decor-float items-center justify-center rounded-base border-2 border-border", className)}
          aria-hidden="true"
        >
          <NextIcon className="size-5" />
        </span>
      </div>
      <p className="mt-2 text-sm">
        {total_donated === 0 && "Donasi pertama Anda akan memulai perjalanan ini. "}
        {formatRupiah(next.min_amount - total_donated)} lagi menuju <strong className="font-heading">{next.name}</strong>.
      </p>
    </div>
  );
}

/** Semua tier berurutan, yang belum dicapai digembok. Menekan salah satunya menampilkan penjelasannya di bawah. */
function TierLadder({ data: { tier: current, next, tiers, total_donated } }: { data: MyTier }) {
  // Tier saat ini sudah dijelaskan di kepala kartu, jadi mulai dari tujuan berikutnya
  const [selectedLevel, setSelectedLevel] = useState((next ?? current).level);
  const selected = tiers[selectedLevel - 1];

  return (
    <div className="mt-6">
      <h3 className="font-heading">Semua tier</h3>
      <p className="text-sm">Tekan salah satu untuk melihat penjelasannya.</p>
      <ol className="mt-4 grid grid-cols-4 gap-x-2 gap-y-3">
        {tiers.map((tier) => {
          const { icon: Icon, className } = TIER_STYLES[tier.key];
          const reached = tier.level <= current.level;
          const isCurrent = tier.level === current.level;
          const isSelected = tier.level === selectedLevel;

          return (
            <Reveal as="li" from="scale" key={tier.key} aria-current={isCurrent ? "step" : undefined} className="grid">
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedLevel(tier.level)}
                className={cn(
                  "group relative flex h-14 items-center justify-center rounded-base border-2 border-border transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden motion-reduce:transition-none",
                  reached ? className : "bg-secondary-background",
                  isSelected && "-translate-y-1 shadow-shadow"
                )}
              >
                <Icon
                  className={cn(
                    "size-6 transition-transform group-hover:scale-125 group-hover:-rotate-12 motion-reduce:transition-none",
                    !reached && "opacity-40"
                  )}
                  aria-hidden="true"
                />
                {!reached && <Lock className="absolute right-1 bottom-1 size-3" aria-hidden="true" />}
                {isCurrent && (
                  <span className="absolute -top-2.5 rounded-base border-2 border-border bg-secondary-background px-1 text-[0.6875rem] leading-tight font-heading text-foreground">
                    Anda
                  </span>
                )}
                <span className="sr-only">
                  {tier.name}, {reached ? "sudah dicapai" : "belum dicapai"}
                </span>
              </button>
            </Reveal>
          );
        })}
      </ol>
      <div aria-live="polite" className="mt-4">
        <TierDetail key={selected.key} tier={selected} missing={selected.min_amount - total_donated} />
      </div>
    </div>
  );
}

function reachedLabel({ min_amount, reached_at }: TierStep) {
  if (!reached_at) return "Sudah Anda capai";
  return `${min_amount === 0 ? "Dimiliki sejak mendaftar," : "Tercapai"} ${formatFullDate(reached_at)}`;
}

/** `missing`: kekurangan donasi untuk mencapainya; nol atau kurang berarti sudah dicapai. */
function TierDetail({ tier, missing }: { tier: TierStep; missing: number }) {
  const { icon: Icon, className } = TIER_STYLES[tier.key];
  const reached = missing <= 0;
  const StatusIcon = reached ? Check : Lock;

  return (
    <div className="flex items-start gap-3 rounded-base border-2 border-border bg-background p-3">
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-base border-2 border-border motion-safe:animate-[icon-pop_500ms_cubic-bezier(0.22,1,0.36,1)]",
          className
        )}
        aria-hidden="true"
      >
        <Icon className="size-6" />
      </span>
      <div className="min-w-0 text-sm">
        <p className="text-base leading-tight font-heading">{tier.name}</p>
        <p>{tier.min_amount === 0 ? "Tanpa minimum donasi" : `Total donasi mulai ${formatRupiah(tier.min_amount)}`}</p>
        <p className="mt-2 text-pretty">{TIER_DESCRIPTIONS[tier.key]}</p>
        <p className="mt-2 flex items-start gap-1.5 font-heading">
          <StatusIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {reached ? reachedLabel(tier) : `Kurang ${formatRupiah(missing)} lagi`}
        </p>
      </div>
    </div>
  );
}
