import { Banknote, HandCoins, ReceiptText } from "lucide-react";
import { ProgressBar } from "@/components/common/ProgressBar";
import { StatCard } from "@/components/common/StatCard";
import { formatRupiah } from "@/lib/format";
import type { FundUsage } from "@/types";

/** Terkumpul, cair, dan terpakai; sama di halaman publik dan halaman kelola. */
export function FundTotals({ funds }: { funds: FundUsage }) {
  // Dibulatkan ke bawah supaya 100% hanya tampil saat seluruh dananya memang sudah dicatat
  const percent = funds.disbursed > 0 ? Math.floor((funds.used / funds.disbursed) * 100) : 0;

  return (
    <div className="@container space-y-4">
      <div className="grid gap-4 @min-[40rem]:grid-cols-3">
        <StatCard label="Terkumpul" value={formatRupiah(funds.collected)} icon={HandCoins} className="bg-main" />
        <StatCard label="Sudah Cair" value={formatRupiah(funds.disbursed)} icon={Banknote} className="bg-info" />
        <StatCard label="Tercatat Terpakai" value={formatRupiah(funds.used)} icon={ReceiptText} className="bg-warning" />
      </div>
      {funds.disbursed > 0 && (
        <div>
          <p className="mb-2 text-sm">
            <span className="font-heading">{percent}%</span> dari dana cair sudah dicatat pemakaiannya
          </p>
          <ProgressBar percent={percent} label="Dana cair yang sudah dicatat" hint={`${percent}% dana cair sudah dicatat`} />
        </div>
      )}
    </div>
  );
}
