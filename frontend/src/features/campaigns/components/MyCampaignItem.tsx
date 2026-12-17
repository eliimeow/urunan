import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useActionAlert } from "@/hooks/useActionAlert";
import { formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { CampaignImagesForm } from "./CampaignImagesForm";
import { CampaignUpdateForm } from "./CampaignUpdateForm";
import { DisbursementForm } from "./DisbursementForm";
import { DocumentUploadForm } from "./DocumentUploadForm";

interface MyCampaignItemProps {
  campaign: Campaign;
  open: boolean;
  onToggle: () => void;
  onChanged: () => Promise<void>;
}

export function MyCampaignItem({ campaign, open, onToggle, onChanged }: MyCampaignItemProps) {
  // Setelah pernah dibuka, panel cukup disembunyikan agar isian form tidak hilang
  const [everOpened, setEverOpened] = useState(false);
  const { alert, run } = useActionAlert();
  const formProps = { campaignId: campaign.id, run, onSuccess: onChanged };

  function handleToggle() {
    setEverOpened(true);
    onToggle();
  }

  return (
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <StatusBadge status={campaign.status} />
            <h3 className="mt-2 text-lg">{campaign.title}</h3>
            <p className="text-sm">
              Terkumpul {formatRupiah(campaign.collected_amount)} / {formatRupiah(campaign.target_amount)}
            </p>
          </div>
          <Button variant="neutral" size="sm" aria-expanded={open} onClick={handleToggle}>
            {open ? "Tutup Kelola" : "Kelola Foto, Bukti, Update & Cairkan"}
          </Button>
        </div>

        {campaign.status === "pending_review" && (
          <Alert tone="info" title="Sedang ditinjau">
            Kampanye akan tampil ke publik setelah disetujui admin.
          </Alert>
        )}
        {campaign.status === "rejected" && (
          <Alert tone="error" title="Kampanye ditolak">
            {campaign.rejection_reason ?? "Perlu perbaikan data."}
          </Alert>
        )}

        {everOpened && (
          <div hidden={!open}>
            {alert}
            <div className="mt-4 grid gap-4 border-t-2 border-border pt-4 md:grid-cols-2">
              <CampaignImagesForm {...formProps} images={campaign.images ?? []} />
              <DocumentUploadForm {...formProps} />
              <CampaignUpdateForm {...formProps} />
              <DisbursementForm {...formProps} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
