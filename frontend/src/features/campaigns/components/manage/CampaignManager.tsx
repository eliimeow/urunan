import { useState, type ReactNode } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card, CardContent } from "@/components/ui/card";
import { useActionAlert } from "@/hooks/useActionAlert";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Disbursement, ManagedCampaign } from "@/types";
import { CampaignImagesForm } from "../CampaignImagesForm";
import { CampaignUpdateForm } from "../CampaignUpdateForm";
import { DisbursementForm } from "../DisbursementForm";
import { DocumentUploadForm } from "../DocumentUploadForm";
import { DonorList } from "../DonorList";
import { CampaignOverview } from "./CampaignOverview";
import { CampaignStatusNotice } from "./CampaignStatusNotice";
import { DocumentList } from "./DocumentList";
import { UpdateList } from "./UpdateList";

type ManageTab = "overview" | "donors" | "images" | "documents" | "updates" | "disbursements";

interface CampaignManagerProps {
  campaign: ManagedCampaign;
  isOwner: boolean;
  onChanged: () => Promise<void>;
}

/** Dashboard satu kampanye: statistik, donatur, foto, bukti, catatan, dan pencairan. */
export function CampaignManager({ campaign, isOwner, onChanged }: CampaignManagerProps) {
  const [tab, setTab] = useState<ManageTab>("overview");
  const { alert, run } = useActionAlert();
  const actionProps = { campaignId: campaign.id, run, onSuccess: onChanged };
  const suspended = campaign.status === "suspended";

  const tabs: TabItem<ManageTab>[] = [
    { value: "overview", label: "Ringkasan" },
    { value: "donors", label: "Donatur" },
    { value: "images", label: `Foto (${campaign.images.length})` },
    { value: "documents", label: `Bukti (${campaign.documents.length})` },
    { value: "updates", label: `Catatan (${campaign.updates.length})` },
    { value: "disbursements", label: "Pencairan" },
  ];

  return (
    <div className="mt-6 space-y-6">
      <CampaignStatusNotice campaign={campaign} isOwner={isOwner} onChanged={onChanged} />
      <Tabs items={tabs} value={tab} onChange={setTab} />
      {alert}

      {tab === "overview" && <CampaignOverview campaign={campaign} />}
      {tab === "donors" && (
        <Card>
          <CardContent>
            <DonorList campaign={campaign} emptyText="Belum ada donatur untuk kampanye ini." />
          </CardContent>
        </Card>
      )}

      {/* Tab berisi formulir disembunyikan, bukan dilepas, agar isiannya tidak hilang */}
      <Panel active={tab === "images"}>
        <CampaignImagesForm {...actionProps} images={campaign.images} />
      </Panel>
      <Panel active={tab === "documents"}>
        <DocumentUploadForm {...actionProps} />
        <DocumentList {...actionProps} documents={campaign.documents} locked={suspended} />
      </Panel>
      <Panel active={tab === "updates"}>
        <CampaignUpdateForm {...actionProps} />
        <UpdateList {...actionProps} updates={campaign.updates} />
      </Panel>
      <Panel active={tab === "disbursements"}>
        <p>
          Saldo yang bisa dicairkan: <span className="font-heading">{formatRupiah(campaign.available_balance)}</span>
        </p>
        {isOwner && !suspended && <DisbursementForm {...actionProps} />}
        <DisbursementList disbursements={campaign.disbursements} />
      </Panel>
    </div>
  );
}

function Panel({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div hidden={!active}>
      <Card>
        <CardContent className="space-y-6">{children}</CardContent>
      </Card>
    </div>
  );
}

function DisbursementList({ disbursements }: { disbursements: Disbursement[] }) {
  if (disbursements.length === 0) return <p className="text-sm">Belum ada pengajuan pencairan.</p>;

  return (
    <ul className="space-y-3">
      {disbursements.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-base border-2 border-border bg-background p-3">
          <div className="min-w-0">
            <p className="font-heading">{formatRupiah(item.amount)}</p>
            <p className="text-xs">
              {item.bank_name} a.n. {item.account_holder} • {formatDate(item.created_at)}
            </p>
            {item.note && <p className="mt-1 text-sm break-words">{item.note}</p>}
          </div>
          <StatusBadge status={item.status} />
        </li>
      ))}
    </ul>
  );
}
