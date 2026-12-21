import { useState, type FormEvent } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { ExpandableText } from "@/components/common/ExpandableText";
import { Field, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { resolveAssetUrl } from "@/lib/assets";
import { formatDateTime } from "@/lib/format";
import type { CampaignUpdate } from "@/types";
import { deleteCampaignUpdate, editCampaignUpdate } from "../../api";
import type { CampaignActionFormProps } from "../ManagePanelForm";

interface UpdateListProps extends CampaignActionFormProps {
  updates: CampaignUpdate[];
  /** Hanya bisa dilihat, tanpa ubah dan hapus. */
  locked: boolean;
}

/** Catatan perkembangan yang sudah dipublikasikan, dengan ubah dan hapus. */
export function UpdateList({ campaignId, updates, locked, run, onSuccess }: UpdateListProps) {
  const [editing, setEditing] = useState<CampaignUpdate | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function remove(update: CampaignUpdate) {
    const confirmed = await confirmAction({
      title: `Hapus "${update.title}"?`,
      description: "Catatan ini akan hilang dari halaman kampanye.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    setDeletingId(update.id);
    if (await run(() => deleteCampaignUpdate(campaignId, update.id), "Gagal menghapus catatan.")) await onSuccess();
    setDeletingId(null);
  }

  async function save(input: { title: string; content: string }) {
    if (!editing) return;
    // Bila gagal, dialog tetap terbuka agar isiannya tidak hilang
    if (!(await run(() => editCampaignUpdate(campaignId, editing.id, input), "Gagal menyimpan catatan."))) return;
    setEditing(null);
    await onSuccess();
  }

  if (updates.length === 0) return <p className="text-sm">Belum ada catatan yang dipublikasikan.</p>;

  return (
    <>
      <ul className="space-y-3">
        {updates.map((update) => (
          <li key={update.id} className="rounded-base border-2 border-border bg-background p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="font-heading break-words">{update.title}</h3>
                <p className="text-xs">{formatDateTime(update.created_at)}</p>
              </div>
              {!locked && (
                <div className="flex gap-2">
                  <Button size="xs" variant="neutral" disabled={deletingId !== null} onClick={() => setEditing(update)}>
                    Ubah
                  </Button>
                  <LoadingButton
                    size="xs"
                    className="bg-danger"
                    loading={deletingId === update.id}
                    disabled={deletingId !== null}
                    onClick={() => remove(update)}
                  >
                    Hapus
                  </LoadingButton>
                </div>
              )}
            </div>
            <div className="mt-2">
              <ExpandableText text={update.content} className="text-sm" />
            </div>
            {update.image && (
              <img
                src={resolveAssetUrl(update.image) ?? ""}
                alt={update.title}
                className="mt-3 max-h-60 max-w-full rounded-base border-2 border-border object-cover"
              />
            )}
          </li>
        ))}
      </ul>

      {editing && <EditDialog key={editing.id} update={editing} onSave={save} onClose={() => setEditing(null)} />}
    </>
  );
}

interface EditDialogProps {
  update: CampaignUpdate;
  onSave: (input: { title: string; content: string }) => Promise<void>;
  onClose: () => void;
}

function EditDialog({ update, onSave, onClose }: EditDialogProps) {
  const [title, setTitle] = useState(update.title);
  const [content, setContent] = useState(update.content);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    await onSave({ title, content });
    setSaving(false);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ubah catatan</DialogTitle>
          <DialogDescription>Perubahan langsung tampil di halaman kampanye.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField label="Judul" required maxLength={160} value={title} onChange={setTitle} />
          <Field label="Isi">
            <Textarea required rows={6} maxLength={5000} value={content} onChange={(e) => setContent(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="neutral" disabled={saving} onClick={onClose}>
              Batal
            </Button>
            <LoadingButton type="submit" loading={saving}>
              Simpan
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
