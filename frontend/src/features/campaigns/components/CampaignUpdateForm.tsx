import { useState } from "react";
import { compactInputClass } from "@/components/ui/form";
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
      submitClassName="bg-emerald-600"
      onSubmit={handleSubmit}
    >
      <input
        required
        placeholder="Judul kabar"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className={compactInputClass}
      />
      <textarea
        required
        rows={2}
        placeholder="Tulis perkembangan kondisi..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className={compactInputClass}
      />
    </ManagePanelForm>
  );
}
