import { useState } from "react";
import { FileInput } from "@/components/common/form";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { CampaignDocument } from "@/types";
import { uploadDocument } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

const DOCUMENT_TYPES: { value: CampaignDocument["type"]; label: string }[] = [
  { value: "medical", label: "Surat Dokter / Medis" },
  { value: "receipt", label: "Nota / Kwitansi" },
  { value: "supporting", label: "Dokumen Pendukung" },
  { value: "other", label: "Lainnya" },
];

export const documentTypeLabel = (type: CampaignDocument["type"]): string =>
  DOCUMENT_TYPES.find((item) => item.value === type)?.label ?? type;

export function DocumentUploadForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [type, setType] = useState<CampaignDocument["type"]>("supporting");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);

  async function handleSubmit() {
    if (!file) return;
    const uploaded = await run(
      () => uploadDocument(campaignId, { type, title, file }),
      "Gagal mengunggah dokumen."
    );
    if (!uploaded) return;

    setTitle("");
    setFile(null);
    setInputKey((key) => key + 1);
    await onSuccess();
  }

  return (
    <ManagePanelForm
      title="Upload Bukti Pendukung"
      submitLabel="Upload Bukti"
      submitClassName="bg-warning"
      onSubmit={handleSubmit}
    >
      <NativeSelect
        value={type}
        onChange={(e) => setType(e.target.value as CampaignDocument["type"])}
        aria-label="Jenis dokumen"
        className="w-full"
      >
        {DOCUMENT_TYPES.map((item) => (
          <NativeSelectOption key={item.value} value={item.value}>
            {item.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <Input
        placeholder="Judul dokumen"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      {/* key: input file hanya bisa dikosongkan dengan membuatnya ulang */}
      <FileInput key={inputKey} required aria-label="File bukti" onChange={setFile} />
    </ManagePanelForm>
  );
}
