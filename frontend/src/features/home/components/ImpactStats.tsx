import { Reveal } from "@/components/common/Reveal";
import { useCountUp } from "@/hooks/useCountUp";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { HomeData } from "@/types";

/** Angka dampak dari database, naik dari 0 saat terlihat. */
export function ImpactStats({ stats }: { stats: HomeData["stats"] | undefined }) {
  return (
    <section aria-label="Dampak Urunan" className="border-b-4 border-border bg-secondary-background">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-6 px-4 py-8 lg:grid-cols-4">
        <Stat label="Donasi terkumpul" value={stats?.total_raised} format={formatRupiah} />
        <Stat label="Donatur" value={stats?.donors_count} />
        <Stat label="Kali donasi" value={stats?.donations_count} />
        <Stat label="Kampanye sedang berjalan" value={stats?.active_campaigns} />
      </dl>
    </section>
  );
}

interface StatProps {
  label: string;
  value: number | undefined;
  format?: (value: number) => string;
}

function Stat({ label, value, format = formatNumber }: StatProps) {
  const counter = useCountUp<HTMLElement>(value ?? 0);

  return (
    <Reveal from="scale" className="flex flex-col-reverse justify-end border-l-4 border-main pl-4">
      <dt className="text-sm">{label}</dt>
      <dd ref={counter.ref} className="text-xl font-heading tabular-nums sm:text-3xl">
        {value === undefined ? "–" : format(counter.value)}
      </dd>
    </Reveal>
  );
}
