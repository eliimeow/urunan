import { Megaphone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DataRow } from "@/components/common/DataRow";
import { DetailDialog, SuspensionAlert } from "@/components/common/DetailDialog";
import { buttonVariants } from "@/components/ui/button";
import { formatRupiah } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
import type { Campaign } from "@/types";
import { historyStatus } from "../utils";
import { CampaignOverviewSections, CampaignStorySections } from "./CampaignInfoSections";

/** Satu kampanye di riwayat; klik untuk info lengkapnya. Banding diajukan di halaman kelola. */
export function CampaignHistoryRow({ campaign }: { campaign: Campaign }) {
  const [open, setOpen] = useState(false);
  const status = historyStatus(campaign) ?? campaign.status;
  const suspension = campaign.active_suspension;
  const manageHref = `/dashboard/campaigns/${campaign.id}`;

  return (
    <>
      <DataRow
        title={campaign.title}
        meta={
          <>
            {campaign.category?.name} • <strong>{formatRupiah(campaign.collected_amount)}</strong> dari{" "}
            {formatRupiah(campaign.target_amount)} • {campaign.donors_count} donatur
            {suspension && (
              <span className="mt-1 block">
                <strong>{tagLabel(suspension.tag)}</strong>: {suspension.reason}
              </span>
            )}
          </>
        }
        status={status}
        onOpen={() => setOpen(true)}
      >
        {status === "suspended" && (
          <Link href={manageHref} className={buttonVariants({ size: "xs" })}>
            Banding
          </Link>
        )}
      </DataRow>

      {open && (
        <DetailDialog
          title={campaign.title}
          description={`Detail kampanye #${campaign.id}`}
          icon={Megaphone}
          tone="bg-main"
          status={status}
          onClose={() => setOpen(false)}
          actions={
            <Link href={manageHref} className={buttonVariants()}>
              Kelola Kampanye
            </Link>
          }
        >
          {suspension && <SuspensionAlert suspension={suspension} />}
          <CampaignOverviewSections campaign={campaign} />
          <CampaignStorySections campaign={campaign} />
        </DetailDialog>
      )}
    </>
  );
}
