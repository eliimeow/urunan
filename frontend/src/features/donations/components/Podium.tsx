import type { CSSProperties } from "react";
import { Starburst } from "@/components/common/Decor";
import { Crown, FriendsLifting } from "@/components/common/illustrations";
import { UserAvatar } from "@/components/common/UserAvatar";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types";
import { RANK_COLORS } from "../rank-colors";

const PLACES = 3;
/** Tinggi panggung mengikuti peringkat, jadi donatur yang seri berdiri sama tinggi. */
const HEIGHTS: Record<number, string> = { 1: "h-28", 2: "h-20", 3: "h-14" };
/** Urutan baca tetap 1-2-3; yang pertama hanya tampil di tengah. */
const ORDER = ["order-2", "order-1", "order-3"];

/** Juara 3 lebih dulu, juara 1 terakhir. Jaraknya 1900ms: sampai donatur sebelumnya selesai muncul (`podium-stand`). */
const DELAYS = ["4000ms", "2100ms", "200ms"];

/**
 * Panggung tiga donatur teratas; harus menempel di tepi bawah section `overflow-clip`, karena panggungnya
 * naik dari balik tepi itu. Tanpa donatur, ilustrasi yang mengisinya.
 */
export function Podium({ entries, loading }: { entries: LeaderboardEntry[]; loading: boolean }) {
  // Tempatnya tetap disediakan supaya tata letak tidak bergeser saat panggungnya naik
  if (loading) return <div className="h-64" />;
  if (entries.length === 0) return <FriendsLifting className="mx-auto w-72" />;

  return (
    <ol aria-label="Tiga donatur teratas" className="flex h-64 items-end justify-center">
      {entries.slice(0, PLACES).map((donor, i) => (
        <li
          key={donor.rank_no}
          className={cn("w-1/3 max-w-44 min-w-0 podium-rise", ORDER[i])}
          style={{ "--podium-delay": DELAYS[i] } as CSSProperties}
        >
          <div className="relative flex flex-col items-center px-1 pb-2 text-center podium-stand">
            <div className={cn("relative", donor.rank_no === 1 ? "mb-5" : "mb-1.5")}>
              {donor.rank_no === 1 && (
                <>
                  <Starburst className="absolute -inset-4 decor-spin text-highlight" />
                  <Crown className="absolute -top-6 left-1/2 z-10 w-9 -translate-x-1/2 crown-drop" />
                </>
              )}
              <UserAvatar name={donor.donor_name} size="lg" className="relative [&_[data-slot=avatar-fallback]]:bg-secondary-background" />
            </div>
            <p className="relative w-full truncate text-sm font-heading">{donor.donor_name}</p>
            <p className="relative text-xs font-heading whitespace-nowrap sm:text-sm">{formatRupiah(donor.total_donated)}</p>
          </div>
          {/* relative: di depan donatur yang naik dari baliknya */}
          <div
            className={cn(
              "relative flex items-start justify-center border-2 border-b-0 border-border pt-2 text-3xl font-heading",
              HEIGHTS[donor.rank_no],
              RANK_COLORS[donor.rank_no]
            )}
          >
            <span className="podium-number">{donor.rank_no}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
