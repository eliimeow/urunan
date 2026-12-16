"use client";

import { useEffect, useState } from "react";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { getLeaderboard, type LeaderboardPeriod } from "@/features/donations/api";
import { LeaderboardTable } from "@/features/donations/components/LeaderboardTable";
import type { LeaderboardEntry } from "@/types";

const PERIODS: TabItem<LeaderboardPeriod>[] = [
  { value: "all", label: "Sepanjang Waktu" },
  { value: "month", label: "Bulan Ini" },
];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getLeaderboard(period)
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Leaderboard Donatur</h1>
          <p className="mt-1 text-xs text-slate-500">
            Menghitung donasi berhasil (paid) yang tidak dicentang anonim.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <Tabs items={PERIODS} value={period} onChange={setPeriod} variant="segmented" />
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat leaderboard...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada data donatur untuk periode ini.
          </div>
        ) : (
          <LeaderboardTable entries={entries} />
        )}
      </div>
    </div>
  );
}
