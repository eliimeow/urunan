"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { Blob, Underlined } from "@/components/common/Decor";
import { EmptyNote } from "@/components/common/EmptyNote";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { LeaderboardSkeleton } from "@/components/common/skeletons";
import { Pagination } from "@/components/common/Pagination";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card } from "@/components/ui/card";
import { getLeaderboard, type LeaderboardPeriod } from "@/features/donations/api";
import { LeaderboardList } from "@/features/donations/components/LeaderboardList";
import { Podium } from "@/features/donations/components/Podium";
import { getErrorMessage } from "@/lib/errors";
import type { LeaderboardEntry } from "@/types";

const PERIODS: TabItem<LeaderboardPeriod>[] = [
  { value: "all", label: "Sepanjang Waktu" },
  { value: "month", label: "Bulan Ini" },
];

const PER_PAGE = 10;

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  // Backend mengirim seluruh peringkat sekaligus, jadi dibagi per halaman di sini
  const meta = {
    current_page: page,
    last_page: Math.ceil(entries.length / PER_PAGE),
    per_page: PER_PAGE,
    total: entries.length,
  };

  useEffect(() => {
    setLoading(true);
    setPage(1);
    setError(null);
    getLeaderboard(period)
      .then(setEntries)
      .catch((err) => {
        setEntries([]);
        setError(getErrorMessage(err, "Silakan coba lagi."));
      })
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <div>
      {/* overflow-clip, bukan hidden: hidden menjadi wadah gulir dan mematikan decor-parallax */}
      <section className="relative overflow-clip border-b-4 border-border bg-main bg-grid">
        <div className="absolute -bottom-28 -left-32 hidden decor-parallax min-[1400px]:block">
          <Blob className="size-72 text-accent" />
        </div>

        <div className="relative mx-auto grid max-w-4xl items-end gap-x-8 px-4 pt-10 md:grid-cols-2">
          <div className="pb-8 md:self-center">
            <Reveal as="h1" from="left" step={0} className="text-4xl tracking-tight md:text-5xl">
              Leaderboard <Underlined className="text-warning">Donatur</Underlined>
            </Reveal>
            <Reveal as="p" from="left" step={1} className="mt-8 text-sm">
              Menghitung donasi berhasil (paid) yang tidak dicentang anonim. Atur tampil atau tidaknya Anda di Pengaturan dashboard.
            </Reveal>
            <Reveal from="left" step={2} className="mt-5">
              <Tabs items={PERIODS} value={period} onChange={setPeriod} />
            </Reveal>
          </div>

          <Podium entries={entries} loading={loading} />
        </div>
      </section>

      <div className="relative isolate">
        <PageBackdrop />
        <div className="mx-auto max-w-4xl px-4 pt-10 pb-32">
          {error && (
            <Alert tone="error" title="Gagal memuat leaderboard">
              {error}
            </Alert>
          )}

          <div className={error ? "mt-6" : undefined}>
            {loading ? (
              <LeaderboardSkeleton />
            ) : entries.length === 0 ? (
              <Card className="overflow-hidden py-0">
                <EmptyNote>{error ? "Data belum bisa ditampilkan." : "Belum ada data donatur untuk periode ini."}</EmptyNote>
              </Card>
            ) : (
              <LeaderboardList
                entries={entries.slice((page - 1) * PER_PAGE, page * PER_PAGE)}
                topTotal={entries[0].total_donated}
              />
            )}
          </div>

          {!loading && <Pagination meta={meta} onChange={setPage} />}
        </div>
      </div>
    </div>
  );
}
