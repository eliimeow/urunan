import Link from "next/link";
import { CoinJar } from "@/components/common/illustrations";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { acceptsDonations, fundingPercent } from "@/features/campaigns/utils";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { FundingSummary } from "./FundingSummary";

/** Jumlah baris koin toples saat penuh. */
const JAR_ROWS = 5;

/** Ringkasan dana dan tombol menuju halaman donasi. Isi toplesnya mengikuti dana yang terkumpul. */
export function DonationCard({ campaign }: { campaign: Campaign }) {
  const percent = fundingPercent(campaign);
  const open = acceptsDonations(campaign);
  // Dibulatkan ke bawah supaya toples baru penuh saat target tercapai, tetapi donasi pertama tetap terlihat
  const level = percent === 0 ? 0 : Math.min(JAR_ROWS, Math.max(1, Math.floor((percent / 100) * JAR_ROWS)));

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-end justify-between gap-3 border-b-2 border-border bg-highlight px-5 pt-5">
        <div className="min-w-0 pb-5">
          <h2 className="text-2xl leading-tight">{headline(campaign, open)}</h2>
        </div>
        <CoinJar level={level} dropKey={percent} className="-mb-1 w-20 shrink-0" />
      </div>
      <div className="p-5">
        <FundingSummary campaign={campaign} />
        <DonateButton campaign={campaign} className="mt-6" />
        {open && <p className="mt-4 text-center text-xs">Mulai dari Rp5.000, dibayar aman lewat Midtrans.</p>}
      </div>
    </Card>
  );
}

export function DonateButton({ campaign, className }: { campaign: Campaign; className?: string }) {
  const style = cn("h-13 w-full text-base", className);

  if (!acceptsDonations(campaign)) {
    return (
      <Button size="lg" disabled className={style}>
        Donasi Ditutup
      </Button>
    );
  }

  return (
    <Link href={`/campaigns/${campaign.slug}/donate`} className={cn(buttonVariants({ size: "lg" }), style)}>
      Donasi Sekarang
    </Link>
  );
}

function headline(campaign: Campaign, open: boolean): string {
  const remaining = campaign.target_amount - campaign.collected_amount;
  if (remaining <= 0) return "Target tercapai!";
  return open ? `Kurang ${formatRupiah(remaining)} lagi` : "Donasi sudah ditutup";
}
