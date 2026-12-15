"use client";

import { useEffect, useState } from "react";
import { apiFetch, formatDate, formatRupiah } from "@/lib/api";
import type { LeaderboardEntry } from "@/types/urunan";

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"all" | "month">("all");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard?period=${period}`)
      .then((res) => setEntries(res.leaderboard || []))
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
          <button
            onClick={() => setPeriod("all")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              period === "all" ? "bg-emerald-600 text-white" : "text-slate-600"
            }`}
          >
            Sepanjang Waktu
          </button>
          <button
            onClick={() => setPeriod("month")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              period === "month" ? "bg-emerald-600 text-white" : "text-slate-600"
            }`}
          >
            Bulan Ini
          </button>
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
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Peringkat</th>
                <th className="px-4 py-3">Donatur</th>
                <th className="px-4 py-3 text-right">Frekuensi</th>
                <th className="px-4 py-3 text-right">Total Donasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((row) => (
                <tr key={row.user_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3.5 font-extrabold text-emerald-700">#{row.rank_no}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-900">{row.donor_name}</p>
                    <p className="text-[11px] text-slate-400">
                      Terakhir berdonasi: {formatDate(row.last_donated_at)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-right text-xs font-semibold text-slate-600">
                    {row.donations_count}x
                  </td>
                  <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700">
                    {formatRupiah(row.total_donated)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
