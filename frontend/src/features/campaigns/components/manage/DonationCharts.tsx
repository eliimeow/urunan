import { TrendingDown, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Reveal } from "@/components/common/Reveal";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCompact, formatDate, formatNumber, formatRupiah } from "@/lib/format";
import type { CampaignStats, CampaignStatsPoint } from "@/types";
import { matchByPosition, morphArea } from "./areaTransition";

const CONFIG = {
  anonymous: { label: "Anonim", color: "var(--danger)" },
  named: { label: "Dengan nama", color: "var(--info)" },
} satisfies ChartConfig;

type Metric = "amount" | "donors";

/** Jam ditulis agar tanggal dibaca sebagai waktu lokal, bukan UTC. */
const localDate = (date: string) => `${date}T00:00:00`;

const periodLabel = ({ start, end }: Pick<CampaignStatsPoint, "start" | "end">): string =>
  start === end ? formatDate(localDate(start)) : `${formatDate(localDate(start))} – ${formatDate(localDate(end))}`;

/** Jumlah hari dari `start` sampai `end`, keduanya ikut dihitung. */
const daysBetween = (start: string, end: string): number => Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;

const shortDay = (date: string): string =>
  new Date(localDate(date)).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

/**
 * Nominal dan jumlah orang di dua grafik terpisah: skalanya jauh berbeda, sehingga satu grafik
 * dengan dua sumbu akan menyesatkan.
 */
export function DonationCharts({ stats }: { stats: CampaignStats }) {
  const { series } = stats;
  const step = series.length > 0 ? daysBetween(series[0].start, series[0].end) : 1;
  const per = step === 1 ? "per hari" : step === 7 ? "per minggu" : `per ${step} hari`;

  // Rentang yang kosong tetap digambar mendatar, agar grafiknya tidak dibongkar saat rentang diganti
  if (stats.donations_count === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">Belum ada donasi.</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal from="left" className="grid min-w-0">
          <MetricChart
            metric="amount"
            title="Jumlah Donasi"
            description={`Rupiah yang masuk ${per}`}
            stats={stats}
            formatValue={formatRupiah}
          />
        </Reveal>
        <Reveal from="right" className="grid min-w-0">
          <MetricChart
            metric="donors"
            title="Orang yang Berdonasi"
            description={`Jumlah donatur ${per}`}
            stats={stats}
            formatValue={(value) => `${formatNumber(value)} orang`}
          />
        </Reveal>
      </div>

      <details className="text-sm">
        <summary className="w-fit cursor-pointer font-heading">Lihat sebagai tabel</summary>
        <div className="mt-3 max-h-80 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Periode</TableHead>
                <TableHead className="text-right">Donasi</TableHead>
                <TableHead className="text-right">Transaksi</TableHead>
                <TableHead className="text-right">Donatur</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {series
                .filter((point) => point.donations > 0)
                .reverse()
                .map((point) => (
                  <TableRow key={point.start}>
                    <TableCell>{periodLabel(point)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRupiah(point.amount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(point.donations)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(point.donors)}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </div>
  );
}

interface MetricChartProps {
  metric: Metric;
  title: string;
  description: string;
  stats: CampaignStats;
  formatValue: (value: number) => string;
}

/** Area Chart - Stacked dari neobrutalism-components. */
function MetricChart({ metric, title, description, stats, formatValue }: MetricChartProps) {
  // Acuannya harus tetap selama datanya sama; data baru memulai animasi
  const data = useMemo(
    () =>
      stats.series.map((point) => {
        const anonymous = metric === "amount" ? point.anonymous_amount : point.anonymous_donors;
        return { ...point, anonymous, named: point[metric] - anonymous };
      }),
    [stats.series, metric]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={CONFIG} className="aspect-auto h-64 w-full" aria-label={`Grafik ${title.toLowerCase()}`}>
          <AreaChart accessibilityLayer data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="start" tickLine={false} axisLine={false} tickMargin={10} minTickGap={16} tickFormatter={shortDay} />
            <YAxis width={58} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={formatCompact} />
            <ChartTooltip
              cursor={{ stroke: "var(--border)" }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => periodLabel(payload[0].payload as CampaignStatsPoint)}
                  formatter={(value, name) => {
                    const { label, color } = CONFIG[name as keyof typeof CONFIG];
                    return (
                      <span className="flex items-center gap-2 text-sm">
                        <span className="size-3.5 rounded-[2px] border border-border" style={{ background: color }} />
                        {label}: {formatValue(Number(value))}
                      </span>
                    );
                  }}
                />
              }
            />
            <ChartLegend content={<Legend />} />
            {/* "monotone", bukan "natural" seperti contohnya, agar lengkungnya tidak turun di bawah nol */}
            {(["anonymous", "named"] as const).map((key) => (
              <Area
                key={key}
                dataKey={key}
                type="monotone"
                stackId="donations"
                fill={`var(--color-${key})`}
                fillOpacity={1}
                stroke="var(--border)"
                strokeWidth={2}
                activeDot={{ fill: "var(--secondary-background)", stroke: "var(--border)", strokeWidth: 2, r: 4 }}
                animationDuration={850}
                animationEasing="ease-in-out"
                animationMatchBy={matchByPosition}
                animationInterpolateFn={morphArea}
              />
            ))}
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col items-start gap-1 text-sm">
        <Trend current={stats.current[metric]} previous={stats.previous[metric]} />
        <span>
          {formatValue(stats.current[metric])}, {periodLabel({ start: stats.series[0].start, end: stats.series[stats.series.length - 1].end })}
        </span>
      </CardFooter>
    </Card>
  );
}

/** ChartLegendContent bawaan memakai warna garis, yang di sini hitam untuk semua lapisan. */
function Legend() {
  return (
    <div className="flex items-center justify-center gap-4 pt-3">
      {Object.entries(CONFIG).map(([key, { label, color }]) => (
        <span key={key} className="flex items-center gap-1.5">
          <span className="size-3 rounded-[2px] border border-border" style={{ background: color }} />
          {label}
        </span>
      ))}
    </div>
  );
}

/** Perbandingan dengan rentang sama panjang sebelumnya. */
function Trend({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return <span className="font-heading">Belum ada donasi di periode sebelumnya</span>;
  if (current === previous) return <span className="font-heading">Sama dengan periode sebelumnya</span>;

  const up = current > previous;
  const percent = (Math.abs(current - previous) / previous) * 100;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className="flex items-center gap-2 font-heading">
      {up ? "Naik" : "Turun"} {percent.toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari periode sebelumnya
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}
