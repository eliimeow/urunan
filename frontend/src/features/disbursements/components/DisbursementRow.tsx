import Link from "next/link";
import { StatusBadge } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Disbursement, MyDisbursement } from "@/types";

interface DisbursementRowProps {
  disbursement: Disbursement | MyDisbursement;
  /** Tampilkan asal kampanye; tidak perlu di halaman kelola kampanye itu sendiri. */
  showCampaign?: boolean;
}

export function DisbursementRow({ disbursement, showCampaign = false }: DisbursementRowProps) {
  const { campaign, note } = disbursement;
  const proofUrl = resolveAssetUrl(disbursement.proof_path);

  return (
    <div className="flex flex-col justify-between gap-3 rounded-base border-2 border-border bg-background p-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <p className="text-lg font-heading">{formatRupiah(disbursement.amount)}</p>
        {showCampaign && campaign && (
          <Link href={`/dashboard/campaigns/${campaign.id}`} className="text-sm break-words underline underline-offset-4 hover:bg-main">
            {campaign.title}
          </Link>
        )}
        <p className="mt-1 text-xs break-words">
          {disbursement.bank_name} a.n. {disbursement.account_holder}
        </p>
        <p className="mt-1 text-xs">
          Diajukan {formatDateTime(disbursement.created_at)}
          {disbursement.processed_at && <> &bull; Diproses {formatDateTime(disbursement.processed_at)}</>}
        </p>
        {note && <p className="mt-2 text-sm break-words">Catatan: {note}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <StatusBadge status={disbursement.status} />
        {proofUrl && (
          <a href={proofUrl} target="_blank" rel="noopener" className={buttonVariants({ variant: "neutral", size: "xs" })}>
            Lihat Bukti
          </a>
        )}
      </div>
    </div>
  );
}
