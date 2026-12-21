import { useState } from "react";
import { AttachmentListField } from "@/components/common/AttachmentField";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { resolveAssetUrl } from "@/lib/assets";
import type { CampaignImage } from "@/types";
import { deleteCampaignImage, uploadCampaignImages } from "../api";
import { ManagePanelForm, type CampaignActionFormProps } from "./ManagePanelForm";

interface CampaignImagesFormProps extends CampaignActionFormProps {
  images: CampaignImage[];
  /** Hanya bisa dilihat, tanpa unggah dan hapus. */
  locked: boolean;
}

export function CampaignImagesForm({ campaignId, images, locked, run, onSuccess }: CampaignImagesFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function handleSubmit() {
    const uploaded = await run(
      () => uploadCampaignImages(campaignId, files),
      "Gagal mengunggah foto."
    );
    if (!uploaded) return;

    setFiles([]);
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
    <div className="space-y-6">
      {!locked && (
        <ManagePanelForm title="Tambah Foto" submitLabel="Upload Foto" onSubmit={handleSubmit}>
          <AttachmentListField
            label="Foto kampanye"
            types={["image/jpeg", "image/png", "image/webp", "image/gif"]}
            maxFiles={5}
            required
            value={files}
            onChange={setFiles}
          />
          <p className="text-xs">Maksimal 5 foto sekali unggah, 10 foto per kampanye.</p>
        </ManagePanelForm>
      )}

      {images.length === 0 ? (
        <p className="text-sm">Belum ada foto yang diunggah.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {images.map((image, i) => (
            <li key={image.id} className="space-y-1">
              <img
                src={resolveAssetUrl(image.path) ?? ""}
                alt={`Foto kampanye ${i + 1}`}
                className="h-20 w-full rounded-base border-2 border-border object-cover"
              />
              {!locked && (
                <Button
                  variant="noShadow"
                  size="xs"
                  disabled={deletingId !== null}
                  onClick={() => handleDelete(image.id)}
                  aria-label={`Hapus foto ${i + 1}`}
                  className="w-full bg-danger"
                >
                  Hapus
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
