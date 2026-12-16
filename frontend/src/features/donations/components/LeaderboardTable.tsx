import { formatDate, formatRupiah } from "@/lib/format";
import type { LeaderboardEntry } from "@/types";

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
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
  );
}
