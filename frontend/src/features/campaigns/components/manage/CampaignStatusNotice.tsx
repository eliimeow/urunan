import { Alert } from "@/components/common/Alert";
import { Card, CardContent } from "@/components/ui/card";
import { AppealPanel } from "@/features/suspension/components/AppealPanel";
import { SuspensionDetails } from "@/features/suspension/components/SuspensionDetails";
import type { ManagedCampaign } from "@/types";
import { submitCampaignAppeal, withdrawCampaignAppeal } from "../../api";

interface CampaignStatusNoticeProps {
  campaign: ManagedCampaign;
  /** Banding hanya bisa diajukan pemilik, bukan admin yang ikut membuka halaman ini. */
  isOwner: boolean;
  onChanged: () => Promise<void>;
}

/** Pemberitahuan untuk kampanye yang ditinjau, ditolak, atau disuspend. */
export function CampaignStatusNotice({ campaign, isOwner, onChanged }: CampaignStatusNoticeProps) {
  const view = campaign.suspension_view;

  async function appeal(text: string) {
    const { message } = await submitCampaignAppeal(campaign.id, text);
    await onChanged();
    return message;
  }

  async function withdraw() {
    const { message } = await withdrawCampaignAppeal(campaign.id);
    await onChanged();
    return message;
  }

  if (campaign.status === "pending_review") {
    return (
      <Alert tone="info" title="Sedang ditinjau" className="mt-0">
        Kampanye akan tampil ke publik setelah disetujui admin.
      </Alert>
    );
  }
  if (campaign.status === "rejected") {
    return (
      <Alert tone="error" title="Kampanye ditolak" className="mt-0">
        {campaign.rejection_reason ?? "Perlu perbaikan data."}
      </Alert>
    );
  }
  if (view?.suspension) {
    return (
      <Card>
        <CardContent>
          <Alert tone="error" title="Kampanye disuspend" className="mt-0">
            Kampanye disembunyikan dari publik, serta tidak bisa menerima donasi atau mencairkan dana untuk sementara.
          </Alert>
          <SuspensionDetails suspension={view.suspension} />
          {isOwner && <AppealPanel view={view} onSubmit={appeal} onWithdraw={withdraw} />}
        </CardContent>
      </Card>
    );
  }
  return null;
}
