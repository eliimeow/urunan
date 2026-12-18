import { useState, type ReactNode } from "react";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card, CardContent } from "@/components/ui/card";
import { CampaignDisbursementHistory } from "@/features/disbursements/components/CampaignDisbursementHistory";
import { useActionAlert } from "@/hooks/useActionAlert";
import { formatRupiah } from "@/lib/format";
import type { ManagedCampaign } from "@/types";
import { CampaignImagesForm } from "../CampaignImagesForm";
import { CampaignUpdateForm } from "../CampaignUpdateForm";
import { DisbursementForm } from "../DisbursementForm";
import { DocumentUploadForm } from "../DocumentUploadForm";
import { DonorList } from "../DonorList";
import { CampaignOverview } from "./CampaignOverview";
import { CampaignStatusNotice } from "./CampaignStatusNotice";
import { DocumentList } from "./DocumentList";
import { UpdateList } from "./UpdateList";

type ManageTab = "overview" | "donors" | "images" | "documents" | "updates" | "disbursements" | "withdrawals";

interface CampaignManagerProps {
  campaign: ManagedCampaign;
  isOwner: boolean;
  onChanged: () => Promise<void>;
}

/** Dashboard satu kampanye: statistik, donatur, foto, bukti, catatan, pencairan, dan riwayat penarikan. */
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
    { value: "withdrawals", label: `Riwayat Penarikan (${campaign.disbursements.length})` },
  ];

  return (
    <div className="mt-6 space-y-6">
      <CampaignStatusNotice campaign={campaign} isOwner={isOwner} onChanged={onChanged} />
      <Reveal from="left">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </Reveal>
      {alert}

      {tab === "overview" && <CampaignOverview campaign={campaign} />}
      {tab === "donors" && (
        <Reveal>
          <Card>
            <CardContent>
              <DonorList campaign={campaign} emptyText="Belum ada donatur untuk kampanye ini." />
            </CardContent>
          </Card>
        </Reveal>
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
      </Panel>
      {tab === "withdrawals" && <CampaignDisbursementHistory disbursements={campaign.disbursements} />}
    </div>
  );
}

function Panel({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div hidden={!active}>
      <Reveal>
        <Card>
          <CardContent className="space-y-6">{children}</CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
