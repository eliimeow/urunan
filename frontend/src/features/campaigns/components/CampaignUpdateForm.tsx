import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addCampaignUpdate } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

export function CampaignUpdateForm({ campaignId, run, onSuccess }: CampaignActionFormProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  async function handleSubmit() {
    const published = await run(
      () => addCampaignUpdate(campaignId, { title, content }),
      "Gagal menambah kabar terbaru."
    );
    if (!published) return;

    setTitle("");
    setContent("");
    await onSuccess();
  }

  return (
    <ManagePanelForm
      title="Kabar Terbaru"
      submitLabel="Publikasikan Update"
      onSubmit={handleSubmit}
    >
      <Input
        required
        placeholder="Judul kabar"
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
    </ManagePanelForm>
  );
}
