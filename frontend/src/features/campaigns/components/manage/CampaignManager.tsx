import { Lock } from "lucide-react";
import { useState } from "react";
import { PanelCard } from "@/components/common/PanelCard";
import { Reveal } from "@/components/common/Reveal";
import { Tabs, type TabItem } from "@/components/common/Tabs";
import { Card, CardContent } from "@/components/ui/card";
import { CampaignDisbursementHistory } from "@/features/disbursements/components/CampaignDisbursementHistory";
import { formatRupiah } from "@/lib/format";
import { runAction } from "@/lib/run-action";
import type { ManagedCampaign } from "@/types";
import { CampaignImagesForm } from "../CampaignImagesForm";
import { CampaignUpdateForm } from "../CampaignUpdateForm";
import { DisbursementForm } from "../DisbursementForm";
import { MAX_DOCUMENTS } from "../../utils";
import { DocumentUploadForm } from "../DocumentUploadForm";
import { DonorList } from "../DonorList";
import { CampaignOverview } from "./CampaignOverview";
import { CampaignStatusNotice } from "./CampaignStatusNotice";
import { DocumentList } from "./DocumentList";
import { LockedNotice } from "./LockedNotice";
import { ExpenseManager } from "./ExpenseManager";
import { UpdateList } from "./UpdateList";

type ManageTab = "overview" | "donors" | "content" | "disbursements" | "expenses" | "withdrawals";

interface CampaignManagerProps {
  campaign: ManagedCampaign;
  isOwner: boolean;
  onChanged: () => Promise<void>;
}

/** Dashboard satu kampanye: statistik, donatur, kelola isi (catatan, foto, bukti), pencairan, pemakaian dana, dan riwayat penarikan. */
export function CampaignManager({ campaign, isOwner, onChanged }: CampaignManagerProps) {
  const [tab, setTab] = useState<ManageTab>("overview");
  const actionProps = { campaignId: campaign.id, run: runAction, onSuccess: onChanged };
  const suspended = campaign.status === "suspended";
  const documentsEditable = campaign.status === "rejected" || campaign.status === "draft";

  const tabs: TabItem<ManageTab>[] = [
    { value: "overview", label: "Ringkasan" },
    { value: "donors", label: "Donatur" },
    { value: "content", label: "Kelola", icon: suspended ? Lock : undefined },
    { value: "disbursements", label: "Pencairan" },
    { value: "expenses", label: "Pemakaian Dana", icon: suspended ? Lock : undefined },
    { value: "withdrawals", label: `Riwayat Penarikan (${campaign.disbursements.length})` },
  ];

  return (
    <div className="mt-6 space-y-6">
      <CampaignStatusNotice campaign={campaign} isOwner={isOwner} onChanged={onChanged} />
      <Reveal from="left">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </Reveal>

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
      <div hidden={tab !== "content"} className="space-y-6">
        {suspended && <LockedNotice />}
        <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
          <PanelCard title={`Catatan (${campaign.updates.length})`} className="min-w-0">
            <div className="space-y-6">
              {!suspended && <CampaignUpdateForm {...actionProps} />}
              <UpdateList {...actionProps} updates={campaign.updates} locked={suspended} />
            </div>
          </PanelCard>
          <div className="min-w-0 space-y-6">
            <PanelCard title={`Foto (${campaign.images.length})`}>
              <CampaignImagesForm {...actionProps} images={campaign.images} locked={suspended} />
            </PanelCard>
            <PanelCard title={`Bukti (${campaign.documents.length})`}>
              <div className="space-y-6">
                {documentsEditable && campaign.documents.length < MAX_DOCUMENTS && <DocumentUploadForm {...actionProps} />}
                <DocumentList {...actionProps} documents={campaign.documents} editable={documentsEditable} />
              </div>
            </PanelCard>
          </div>
        </div>
      </div>
      <div hidden={tab !== "disbursements"}>
        <Reveal>
          <Card>
            <CardContent className="space-y-6">
              <p>
                Saldo yang bisa dicairkan: <span className="font-heading">{formatRupiah(campaign.available_balance)}</span>
              </p>
              {isOwner && !suspended && <DisbursementForm {...actionProps} />}
            </CardContent>
          </Card>
        </Reveal>
      </div>
      <div hidden={tab !== "expenses"}>
        <ExpenseManager campaignId={campaign.id} locked={suspended} />
      </div>
      {tab === "withdrawals" && <CampaignDisbursementHistory disbursements={campaign.disbursements} />}
    </div>
  );
}
