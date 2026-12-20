import { HandCoins, Receipt, Users, Wallet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingState } from "@/components/common/Loading";
import { ProgressBar } from "@/components/common/ProgressBar";
import { Reveal } from "@/components/common/Reveal";
import { StatCard } from "@/components/common/StatCard";
import { TierBadge } from "@/components/common/TierBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { RANK_COLORS } from "@/features/donations/rank-colors";
import { getErrorMessage } from "@/lib/errors";
import { formatNumber, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CampaignStats, ManagedCampaign, TopDonor } from "@/types";
import { getCampaignStats, type StatsRange } from "../../api";
import { fundingPercent } from "../../utils";
import { DonationCharts } from "./DonationCharts";

const RANGES: { value: StatsRange; label: string }[] = [
  { value: 7, label: "7 hari terakhir" },
  { value: 30, label: "30 hari terakhir" },
  { value: 91, label: "3 bulan terakhir" },
];

/** Angka utama, grafik donasi, dan donatur teratas. */
export function CampaignOverview({ campaign }: { campaign: ManagedCampaign }) {
  const [days, setDays] = useState<StatsRange>(30);
  const [stats, setStats] = useState<CampaignStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    getCampaignStats(campaign.id, days)
      .then((result) => !ignore && setStats(result))
      .catch((err) => !ignore && setError(getErrorMessage(err, "Gagal memuat statistik.")))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [campaign.id, days, attempt]);

  const percent = fundingPercent(campaign);

  return (
    <div className="space-y-6">
      {/* Di ponsel, kartu rupiah (pertama dan terakhir) selebar grid karena nominalnya tidak muat di setengahnya */}
      <div className="grid grid-cols-2 gap-4 max-sm:[&>:first-child]:col-span-2 max-sm:[&>:last-child]:col-span-2 lg:grid-cols-4">
        <StatCard label="Terkumpul" value={formatRupiah(campaign.collected_amount)} icon={HandCoins} className="bg-main" />
        <StatCard label="Donatur" value={stats ? formatNumber(stats.donors_count) : "…"} icon={Users} className="bg-info" />
        <StatCard label="Transaksi Donasi" value={stats ? formatNumber(stats.donations_count) : "…"} icon={Receipt} className="bg-warning" />
        <StatCard label="Bisa Dicairkan" value={formatRupiah(campaign.available_balance)} icon={Wallet} className="bg-highlight" />
      </div>

      <Reveal>
        <Card>
          <CardContent>
            <div className="mb-3 flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-heading">{formatNumber(percent)}% dari target</span>
              <span>Target {formatRupiah(campaign.target_amount)}</span>
            </div>
            <ProgressBar percent={percent} />
          </CardContent>
        </Card>
      </Reveal>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Reveal as="h2" from="left" className="text-xl">
            Statistik Donasi
          </Reveal>
          <div className="flex items-center gap-3">
            {stats && loading && <Spinner aria-label="Memuat data" />}
            <NativeSelect value={days} onChange={(e) => setDays(Number(e.target.value) as StatsRange)} aria-label="Rentang waktu grafik">
              {RANGES.map((range) => (
                <NativeSelectOption key={range.value} value={range.value}>
                  {range.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>

        {error && (
          <Alert tone="error" className="mt-0">
            {error}
            <Button variant="neutral" size="xs" onClick={retry} className="mt-2">
              Coba lagi
            </Button>
          </Alert>
        )}
        {!stats && loading && <LoadingState label="Memuat statistik..." />}
        {stats && (
          // Tidak diredupkan saat memuat: grafik lama tetap tampil lalu berubah ke data baru
          <div className="space-y-6" aria-busy={loading}>
            <DonationCharts stats={stats} />
            <Reveal>
              <TopDonors donors={stats.top_donors} />
            </Reveal>
          </div>
        )}
      </section>
    </div>
  );
}

function TopDonors({ donors }: { donors: TopDonor[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Donatur Tertinggi</CardTitle>
      </CardHeader>
      <CardContent>
        {donors.length === 0 ? (
          <p className="text-sm">Belum ada donatur yang menampilkan namanya.</p>
        ) : (
          <ol className="space-y-3">
            {donors.map((donor, index) => (
              <Reveal as="li" key={donor.user_id} from="left" className="flex items-center gap-3 rounded-base border-2 border-border bg-background p-3">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-base border-2 border-border font-heading",
                    RANK_COLORS[index + 1] ?? "bg-background"
                  )}
                >
                  {index + 1}
                </span>
                <UserAvatar name={donor.name} src={donor.avatar} size="sm" />
                {/* Di ponsel nominal turun ke bawah nama, supaya nama dan tier tidak terjepit */}
                <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 font-heading break-words">{donor.name}</span>
                      {donor.tier && <TierBadge tier={donor.tier} size="sm" />}
                    </div>
                    <span className="block text-xs">{formatNumber(donor.donations)} kali donasi</span>
                  </div>
                  <span className="font-heading whitespace-nowrap">{formatRupiah(donor.total)}</span>
                </div>
              </Reveal>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs">Dihitung sejak kampanye dibuat. Donasi anonim tidak masuk peringkat.</p>
      </CardContent>
    </Card>
  );
}
