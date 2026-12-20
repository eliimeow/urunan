import type { ComponentProps } from "react";
import { StatArt } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/useCountUp";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { HomeData } from "@/types";

/** Angka dampak dari database, naik dari 0 saat terlihat. */
export function ImpactStats({ stats }: { stats: HomeData["stats"] | undefined }) {
  return (
    <section aria-label="Dampak Urunan" className="border-b-4 border-border bg-secondary-background">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-5">
        {/* Total donasi paling penting, jadi kotaknya paling besar dan satu-satunya yang berwarna */}
        <Stat
          label="Donasi terkumpul"
          value={stats?.total_raised}
          format={formatRupiah}
          art="raised"
          className="col-span-full bg-main lg:col-span-1"
          valueClassName="text-3xl sm:text-4xl"
        />
        <Stat
          label="Donatur"
          value={stats?.donors_count}
          art="donors"
        />
        <Stat
          label="Kali donasi"
          value={stats?.donations_count}
          art="donations"
        />
        <Stat
          label="Kampanye sedang berjalan"
          value={stats?.active_campaigns}
          art="campaigns"
          className="col-span-2 sm:col-span-1"
        />
      </dl>
    </section>
  );
}

interface StatProps {
  label: string;
  art: ComponentProps<typeof StatArt>["name"];
  value: number | undefined;
  format?: (value: number) => string;
  className?: string;
  valueClassName?: string;
}

function Stat({ label, art, value, format = formatNumber, className, valueClassName }: StatProps) {
  const counter = useCountUp<HTMLElement>(value ?? 0);

  return (
    <Reveal
      from="scale"
      className={cn("flex flex-col-reverse justify-end rounded-base border-2 border-border p-4 shadow-shadow sm:p-5", className)}
    >
      <dt className="text-sm">{label}</dt>
      <dd ref={counter.ref} className={cn("text-3xl font-heading tabular-nums", valueClassName)}>
        <StatArt name={art} className="mb-3 size-16" />
        {value === undefined ? "–" : format(counter.value)}
      </dd>
    </Reveal>
  );
}
