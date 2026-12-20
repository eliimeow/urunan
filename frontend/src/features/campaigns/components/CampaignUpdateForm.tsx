import { useState } from "react";
import { AttachmentField } from "@/components/common/AttachmentField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addCampaignUpdate } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

export function CampaignUpdateForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [image, setImage] = useState<File | null>(null);

  async function handleSubmit() {
    const published = await run(
      () => addCampaignUpdate(campaignId, { title, content, image }),
      "Gagal menambah catatan."
    );
    if (!published) return;

    setTitle("");
    setContent("");
    setImage(null);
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
        maxLength={5000}
        placeholder="Tulis perkembangan kondisi..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <AttachmentField label="Gambar catatan (opsional)" value={image} onChange={setImage} />
    </ManagePanelForm>
  );
}
