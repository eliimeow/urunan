import { useState } from "react";
import type { RunAction } from "@/hooks/useActionFeedback";
import { formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { CampaignUpdateForm } from "./CampaignUpdateForm";
import { DisbursementForm } from "./DisbursementForm";
import { DocumentUploadForm } from "./DocumentUploadForm";

interface MyCampaignItemProps {
  campaign: Campaign;
  open: boolean;
  onToggle: () => void;
  run: RunAction;
  onChanged: () => Promise<void>;
}

export function MyCampaignItem({ campaign, open, onToggle, run, onChanged }: MyCampaignItemProps) {
  // Setelah pernah dibuka, panel cukup disembunyikan agar isian form tidak hilang
  const [everOpened, setEverOpened] = useState(false);
  const formProps = { campaignId: campaign.id, run, onSuccess: onChanged };

  function handleToggle() {
    setEverOpened(true);
    onToggle();
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
            {campaign.status}
          </span>
          <h3 className="mt-1.5 text-base font-bold text-slate-900">{campaign.title}</h3>
          <p className="text-xs text-slate-500">
            Terkumpul {formatRupiah(campaign.collected_amount)} / {formatRupiah(campaign.target_amount)}
          </p>
        </div>
        <button
          onClick={handleToggle}
          className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          {open ? "Tutup Kelola" : "Kelola Bukti, Update & Cairkan"}
        </button>
      </div>

      {everOpened && (
        <div hidden={!open}>
          <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-3">
            <DocumentUploadForm {...formProps} />
            <CampaignUpdateForm {...formProps} />
            <DisbursementForm {...formProps} />
          </div>
        </div>
      )}
    </div>
  );
}
