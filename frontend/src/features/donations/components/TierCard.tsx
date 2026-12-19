import { Lock } from "lucide-react";
import Link from "next/link";
import { Alert } from "@/components/common/Alert";
import { Hint } from "@/components/common/Hint";
import { ProgressBar } from "@/components/common/ProgressBar";
import { FormSkeleton } from "@/components/common/skeletons";
import { TIER_STYLES, TierBadge, tierHint } from "@/components/common/TierBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLoad } from "@/hooks/useLoad";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MyTier } from "@/types";
import { getMyTier } from "../api";

/** Tier milik sendiri beserta kemajuannya; tetap tampil walau disembunyikan dari publik (`hidden`). */
export function TierCard({ hidden }: { hidden: boolean }) {
  const { data, error, reload } = useLoad(getMyTier);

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
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">Tier Donatur</h2>
          <TierBadge tier={data.tier} />
        </div>
        <TierProgress data={data} />
        <TierLadder data={data} />
        {hidden && (
          <p className="mt-4 text-sm">
            Badge ini sedang disembunyikan dari publik. Ubah di{" "}
            <Link href="/dashboard?tab=settings" className="text-link">
              Pengaturan
            </Link>
            .
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function TierProgress({ data: { next, total_donated, percent } }: { data: MyTier }) {
  if (!next) {
    return (
      <p className="mt-4 text-sm">
        Total donasi Anda <strong className="font-heading">{formatRupiah(total_donated)}</strong>, tier tertinggi. Terima kasih atas
        kebaikan Anda!
      </p>
    );
  }

  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap justify-between gap-x-4 text-sm">
        <strong className="font-heading">{formatRupiah(total_donated)}</strong>
        <span>dari {formatRupiah(next.min_amount)}</span>
      </div>
      <ProgressBar percent={percent} label={`Kemajuan menuju ${next.name}`} hint={`${percent}% menuju ${next.name}`} />
      <p className="mt-2 text-sm">
        {total_donated === 0 && "Donasi pertama Anda akan memulai perjalanan ini. "}
        {formatRupiah(next.min_amount - total_donated)} lagi menuju <strong className="font-heading">{next.name}</strong>.
      </p>
    </div>
  );
}

/** Semua tier berurutan; yang belum dicapai digembok. Berupa tombol agar penjelasannya terbuka lewat keyboard. */
function TierLadder({ data: { tier: current, tiers } }: { data: MyTier }) {
  return (
    <ol aria-label="Semua tier" className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
      {tiers.map((tier) => {
        const { icon: Icon, className } = TIER_STYLES[tier.key];
        const reached = tier.level <= current.level;
        const isCurrent = tier.level === current.level;

        return (
          <li key={tier.key} aria-current={isCurrent ? "step" : undefined} className="grid">
            <Hint label={`${tier.name}. ${tierHint(tier)}`}>
              <button
                type="button"
                className={cn(
                  "relative flex h-12 items-center justify-center rounded-base border-2 border-border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden [&>svg:first-child]:size-5",
                  reached ? className : "bg-secondary-background",
                  isCurrent && "shadow-shadow"
                )}
              >
                <Icon className={cn(!reached && "opacity-30")} aria-hidden="true" />
                {!reached && <Lock className="absolute right-1 bottom-1 size-3" aria-hidden="true" />}
                <span className="sr-only">
                  {tier.name}, {reached ? "sudah dicapai" : `mulai ${formatRupiah(tier.min_amount)}`}
                </span>
              </button>
            </Hint>
          </li>
        );
      })}
    </ol>
  );
}
