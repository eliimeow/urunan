"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { TableSkeleton } from "@/components/common/skeletons";
import { Pagination } from "@/components/common/Pagination";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card } from "@/components/ui/card";
import { getLeaderboard, type LeaderboardPeriod } from "@/features/donations/api";
import { LeaderboardTable } from "@/features/donations/components/LeaderboardTable";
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
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Reveal as="h1" from="left" step={0} className="text-3xl">
            Leaderboard Donatur
          </Reveal>
          <Reveal as="p" from="left" step={1} className="mt-1 text-sm">
            Menghitung donasi berhasil (paid) yang tidak dicentang anonim.
          </Reveal>
        </div>

        <Reveal from="right" step={2}>
          <Tabs items={PERIODS} value={period} onChange={setPeriod} />
        </Reveal>
      </div>

      {error && (
        <Alert tone="error" title="Gagal memuat leaderboard">
          {error}
        </Alert>
      )}

      <Reveal from="below" step={3} className="mt-6">
        <Card className="overflow-hidden py-0">
          {loading ? (
            <TableSkeleton />
          ) : entries.length === 0 ? (
            <div className="p-8 text-center text-sm">
              {error ? "Data belum bisa ditampilkan." : "Belum ada data donatur untuk periode ini."}
            </div>
          ) : (
            <LeaderboardTable entries={entries.slice((page - 1) * PER_PAGE, page * PER_PAGE)} />
          )}
        </Card>
      </Reveal>

      {!loading && <Pagination meta={meta} onChange={setPage} />}
    </div>
  );
}
