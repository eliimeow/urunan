import { Reveal } from "@/components/common/Reveal";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types";
import { RANK_COLORS } from "../rank-colors";

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <Table className="border-0 max-sm:text-xs max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5">
      <TableHeader>
        <TableRow className="bg-main">
          <TableHead>Peringkat</TableHead>
          <TableHead>Donatur</TableHead>
          <TableHead className="text-right">Frekuensi</TableHead>
          <TableHead className="text-right">Total Donasi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((row) => (
          // Dari kiri: gerakan ke kanan atau bawah memunculkan scrollbar di pembungkus tabel
          <Reveal
            as="tr"
            key={row.user_id}
            from="left"
            className="group border-b-2 border-border bg-secondary-background"
          >
            <TableCell>
              <Badge
                variant="neutral"
                className={cn(
                  "text-sm font-heading duration-400 motion-safe:transition-transform motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6",
                  RANK_COLORS[row.rank_no]
                )}
              >
                #{row.rank_no}
              </Badge>
            </TableCell>
            <TableCell>
              <p className="font-heading">{row.donor_name}</p>
              <p className="text-xs">Terakhir berdonasi: {formatDate(row.last_donated_at)}</p>
            </TableCell>
            <TableCell className="text-right">{row.donations_count}x</TableCell>
            <TableCell className="text-right font-heading whitespace-nowrap">
              {formatRupiah(row.total_donated)}
            </TableCell>
          </Reveal>
        ))}
      </TableBody>
    </Table>
  );
}
