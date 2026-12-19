import { useState } from "react";
import { DataRow } from "@/components/common/DataRow";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Disbursement, MyDisbursement } from "@/types";
import { DisbursementDetailDialog } from "./DisbursementDetailDialog";

interface DisbursementRowProps {
  disbursement: Disbursement | MyDisbursement;
  /** Tampilkan asal kampanye; tidak perlu di halaman kelola kampanye itu sendiri. */
  showCampaign?: boolean;
}

/** Satu penarikan milik pengguna; klik untuk info lengkapnya. */
export function DisbursementRow({ disbursement, showCampaign = false }: DisbursementRowProps) {
  const [open, setOpen] = useState(false);
  const { campaign } = disbursement;

  return (
    <>
      <DataRow
        title={formatRupiah(disbursement.amount)}
        meta={
          <>
            {showCampaign && campaign && <span className="block">{campaign.title}</span>}
            {disbursement.bank_name} a.n. {disbursement.account_holder} • {formatDateTime(disbursement.created_at)}
          </>
        }
        status={disbursement.status}
        onOpen={() => setOpen(true)}
      />
      {open && (
        <DisbursementDetailDialog
          disbursement={disbursement}
          manageHref={showCampaign && campaign ? `/dashboard/campaigns/${campaign.id}` : undefined}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
