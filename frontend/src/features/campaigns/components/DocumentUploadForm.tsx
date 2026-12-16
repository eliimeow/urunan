import { useState } from "react";
import { compactInputClass } from "@/components/ui/form";
import type { CampaignDocument } from "@/types";
import { uploadDocument } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

const DOCUMENT_TYPES: { value: CampaignDocument["type"]; label: string }[] = [
  { value: "medical", label: "Surat Dokter / Medis" },
  { value: "receipt", label: "Nota / Kwitansi" },
  { value: "supporting", label: "Dokumen Pendukung" },
  { value: "other", label: "Lainnya" },
];

export function DocumentUploadForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [type, setType] = useState<CampaignDocument["type"]>("supporting");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function handleSubmit() {
    if (!file) return;
    const uploaded = await run(
      () => uploadDocument(campaignId, { type, title, file }),
      "Gagal mengunggah dokumen."
    );
    if (!uploaded) return;

    setTitle("");
    setFile(null);
    await onSuccess();
  }

  return (
    <ManagePanelForm
      title="Upload Bukti Pendukung"
      submitLabel="Upload Bukti"
      submitClassName="bg-slate-800"
      onSubmit={handleSubmit}
    >
      <select
        value={type}
        onChange={(e) => setType(e.target.value as CampaignDocument["type"])}
        className={compactInputClass}
      >
        {DOCUMENT_TYPES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <input
        placeholder="Judul dokumen"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className={compactInputClass}
      />
      <input
        type="file"
        required
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="w-full text-[11px]"
      />
    </ManagePanelForm>
  );
}
