import { useState } from "react";
import { FileInput } from "@/components/common/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addCampaignUpdate } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

export function CampaignUpdateForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);

  async function handleSubmit() {
    const published = await run(
      () => addCampaignUpdate(campaignId, { title, content, image }),
      "Gagal menambah catatan."
    );
    if (!published) return;

    setTitle("");
    setContent("");
    setImage(null);
    setInputKey((key) => key + 1);
    await onSuccess();
  }

  return (
    <ManagePanelForm
      title="Tulis Catatan Perkembangan"
      submitLabel="Publikasikan Catatan"
      onSubmit={handleSubmit}
    >
      <Input
        required
        placeholder="Judul catatan"
        maxLength={160}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Textarea
        required
        rows={2}
        placeholder="Tulis perkembangan kondisi..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      {/* key: input file hanya bisa dikosongkan dengan membuatnya ulang */}
      <FileInput
        key={inputKey}
        accept="image/*"
        aria-label="Gambar catatan (opsional)"
        onChange={setImage}
      />
    </ManagePanelForm>
  );
}
