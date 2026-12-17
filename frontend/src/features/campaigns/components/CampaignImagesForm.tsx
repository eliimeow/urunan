import { useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveAssetUrl } from "@/lib/assets";
import type { CampaignImage } from "@/types";
import { deleteCampaignImage, uploadCampaignImages } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

interface CampaignImagesFormProps extends CampaignActionFormProps {
  images: CampaignImage[];
}

export function CampaignImagesForm({ campaignId, images, run, onSuccess }: CampaignImagesFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [inputKey, setInputKey] = useState(0);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function handleSubmit() {
    const uploaded = await run(
      () => uploadCampaignImages(campaignId, files),
      "Gagal mengunggah foto."
    );
    if (!uploaded) return;

    setFiles([]);
    setInputKey((key) => key + 1);
    await onSuccess();
  }

  async function handleDelete(imageId: number) {
    const confirmed = await confirmAction({
      title: "Hapus foto ini?",
      description: "Foto akan hilang dari halaman kampanye dan tidak bisa dikembalikan.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    setDeletingId(imageId);
    const deleted = await run(
      () => deleteCampaignImage(campaignId, imageId),
      "Gagal menghapus foto."
    );
    if (deleted) await onSuccess();
    setDeletingId(null);
  }

  return (
    <ManagePanelForm title="Foto Kampanye" submitLabel="Upload Foto" onSubmit={handleSubmit}>
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((image) => (
            <div key={image.id} className="space-y-1">
              <img
                src={resolveAssetUrl(image.path) ?? ""}
                alt=""
                className="h-20 w-full rounded-base border-2 border-border object-cover"
              />
              <Button
                variant="noShadow"
                size="xs"
                disabled={deletingId !== null}
                onClick={() => handleDelete(image.id)}
                className="w-full bg-danger"
              >
                Hapus
              </Button>
            </div>
          ))}
        </div>
      )}
      {/* key: input file hanya bisa dikosongkan dengan membuatnya ulang */}
      <Input
        key={inputKey}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        required
        aria-label="Pilih foto kampanye"
        onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
        className="cursor-pointer file:mr-3 file:cursor-pointer"
      />
      <p className="text-xs">Maksimal 5 foto sekali unggah, 4 MB per foto, 10 foto per kampanye.</p>
    </ManagePanelForm>
  );
}
