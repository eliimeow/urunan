import type { ReactNode } from "react";
import { Dots, Sparkle, Starburst } from "@/components/common/Decor";
import { Reveal } from "@/components/common/Reveal";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/useCountUp";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { HomeData } from "@/types";

/** Angka dampak dari database, naik dari 0 saat terlihat. */
export function ImpactStats({ stats }: { stats: HomeData["stats"] | undefined }) {
  return (
    <section aria-label="Dampak Urunan" className="relative border-b-4 border-border bg-secondary-background">
      <Dots className="absolute top-8 right-6 hidden h-32 w-16 min-[1400px]:block" />
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 lg:grid-cols-4">
        <Stat
          label="Donasi terkumpul"
          value={stats?.total_raised}
          format={formatRupiah}
          mark={<Starburst className="size-11 text-warning" />}
        />
        <Stat
          label="Donatur"
          value={stats?.donors_count}
          mark={
            <>
              <Disc className="bg-highlight" />
              <Disc className="-ml-4 bg-info" />
            </>
          }
        />
        <Stat
          label="Kali donasi"
          value={stats?.donations_count}
          mark={
            <span className="flex h-10 items-end">
              <Bar className="h-4 bg-main" />
              <Bar className="h-7 bg-main" />
              <Bar className="h-10 bg-main" />
            </span>
          }
        />
        <Stat
          label="Kampanye sedang berjalan"
          value={stats?.active_campaigns}
          mark={<Sparkle className="size-11 text-accent" />}
        />
      </dl>
    </section>
  );
}

const Disc = ({ className }: { className: string }) => (
  <span className={cn("size-10 rounded-full border-3 border-border", className)} />
);

const Bar = ({ className }: { className: string }) => (
  <span className={cn("-mr-[3px] w-4 border-3 border-border", className)} />
);

interface StatProps {
  label: string;
  /** Bentuk geometris kecil di atas angka. */
  mark: ReactNode;
  value: number | undefined;
  format?: (value: number) => string;
}

function Stat({ label, mark, value, format = formatNumber }: StatProps) {
  const counter = useCountUp<HTMLElement>(value ?? 0);

  return (
    <Reveal from="scale" className="flex flex-col-reverse justify-end">
      <dt className="text-sm">{label}</dt>
      <dd ref={counter.ref} className="text-xl font-heading tabular-nums sm:text-3xl">
        <span aria-hidden="true" className="mb-3 flex h-11 items-center">
          {mark}
        </span>
        {value === undefined ? "–" : format(counter.value)}
      </dd>
    </Reveal>
  );
}
