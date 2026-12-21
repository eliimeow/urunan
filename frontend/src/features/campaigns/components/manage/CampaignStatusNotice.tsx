import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Card, CardContent } from "@/components/ui/card";
import { AppealPanel } from "@/features/suspension/components/AppealPanel";
import { SuspensionDetails } from "@/features/suspension/components/SuspensionDetails";
import { runAction } from "@/lib/run-action";
import type { ManagedCampaign } from "@/types";
import { resubmitCampaign, submitCampaignAppeal, withdrawCampaignAppeal } from "../../api";

interface CampaignStatusNoticeProps {
  campaign: ManagedCampaign;
  /** Banding hanya bisa diajukan pemilik, bukan admin yang ikut membuka halaman ini. */
  isOwner: boolean;
  onChanged: () => Promise<void>;
}

/** Pemberitahuan untuk kampanye yang ditinjau, ditolak, atau disuspend. */
export function CampaignStatusNotice({ campaign, isOwner, onChanged }: CampaignStatusNoticeProps) {
  const view = campaign.suspension_view;

  async function appeal(text: string, files: File[]) {
    const { message } = await submitCampaignAppeal(campaign.id, text, files);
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
        {isOwner && <Resubmit campaign={campaign} onChanged={onChanged} />}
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

function Resubmit({ campaign, onChanged }: Pick<CampaignStatusNoticeProps, "campaign" | "onChanged">) {
  const [sending, setSending] = useState(false);
  const hasDocument = campaign.documents.length > 0;

  async function resubmit() {
    setSending(true);
    if (await runAction(() => resubmitCampaign(campaign.id), "Gagal mengajukan ulang kampanye.")) await onChanged();
    setSending(false);
  }

  return (
    <div className="mt-3 space-y-3">
      <p>
        {hasDocument
          ? "Perbarui bukti di tab Kelola bila perlu, lalu ajukan ulang."
          : "Unggah minimal 1 bukti di tab Kelola sebelum mengajukan ulang."}
      </p>
      <LoadingButton size="sm" variant="neutral" loading={sending} disabled={!hasDocument} onClick={resubmit}>
        Ajukan Ulang
      </LoadingButton>
    </div>
  );
}
