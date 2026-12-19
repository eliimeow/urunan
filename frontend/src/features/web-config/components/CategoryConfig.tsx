import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { ActionButton } from "@/components/common/DataRow";
import { EmptyNote } from "@/components/common/EmptyNote";
import { TextField } from "@/components/common/form";
import { LoadError } from "@/components/common/LoadError";
import { LoadingButton } from "@/components/common/LoadingButton";
import { ListSkeleton } from "@/components/common/skeletons";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { categoryIcon, ICON_LABELS, type CategoryIconName } from "@/features/campaigns/category-icon";
import { useLoad } from "@/hooks/useLoad";
import { runAction } from "@/lib/run-action";
import type { AdminCategory } from "@/types";
import { deleteCategory, getAdminCategories, saveCategory } from "../api";
import { OptionField } from "./LinkFields";

export function CategoryConfig() {
  const { data, error, reload } = useLoad(getAdminCategories);
  /** null: menambah kategori baru; undefined: form tertutup. */
  const [editing, setEditing] = useState<AdminCategory | null | undefined>(undefined);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <ListSkeleton />;

  async function toggle({ id, name, icon, is_active }: AdminCategory) {
    const saved = await runAction(
      () => saveCategory(id, { name, icon: icon ?? "ellipsis", is_active: !is_active }),
      "Gagal mengubah status kategori."
    );
    if (saved) await reload();
  }

  async function remove(category: AdminCategory) {
    const confirmed = await confirmAction({
      title: `Hapus kategori ${category.name}?`,
      description: "Kategori dihapus permanen dan tidak bisa dipilih lagi.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    if (await runAction(() => deleteCategory(category.id), "Gagal menghapus kategori.")) await reload();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-64 text-sm">
          Kategori nonaktif tidak bisa dipilih untuk kampanye baru. Kampanye yang sudah memakainya tetap tampil.
        </p>
        <Button onClick={() => setEditing(null)}>
          <Plus /> Tambah Kategori
        </Button>
      </div>

      {data.length === 0 ? (
        <EmptyNote>Belum ada kategori. Mahasiswa belum bisa membuat kampanye.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {data.map((category) => {
            const Icon = categoryIcon(category);
            return (
              <li
                key={category.id}
                className="flex flex-col gap-4 rounded-base border-2 border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-base border-2 border-border bg-secondary-background">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-heading break-words">{category.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <StatusBadge status={category.is_active ? "active" : "inactive"} />
                      {category.campaigns_count} kampanye
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <ActionButton tone="neutral" hint="Ubah nama atau ikon" onClick={async () => setEditing(category)}>
                    Edit
                  </ActionButton>
                  <ActionButton
                    tone={category.is_active ? "warning" : "success"}
                    hint={category.is_active ? "Sembunyikan dari pilihan kategori" : "Tampilkan lagi di pilihan kategori"}
                    onClick={() => toggle(category)}
                  >
                    {category.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </ActionButton>
                  {category.campaigns_count === 0 && (
                    <ActionButton tone="danger" hint="Hapus kategori yang belum dipakai" onClick={() => remove(category)}>
                      Hapus
                    </ActionButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing !== undefined && (
        <CategoryDialog
          category={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            reload();
          }}
        />
      )}
    </div>
  );
}

interface CategoryDialogProps {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: () => void;
}

function CategoryDialog({ category, onClose, onSaved }: CategoryDialogProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState((category?.icon ?? "ellipsis") as CategoryIconName);
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [nameError, setNameError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const Icon = categoryIcon({ icon });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setNameError("Nama kategori wajib diisi.");
      return;
    }
    setNameError(undefined);

    setSaving(true);
    const saved = await runAction(
      () => saveCategory(category?.id ?? null, { name: name.trim(), icon, is_active: isActive }),
      "Gagal menyimpan kategori."
    );
    setSaving(false);
    if (saved) onSaved();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Ubah Kategori" : "Tambah Kategori"}</DialogTitle>
          <DialogDescription>Nama dan ikon tampil di filter, kartu, dan form kampanye.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextField label="Nama" value={name} onChange={setName} error={nameError} maxLength={80} autoComplete="off" />
          <div className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <OptionField label="Ikon" labels={ICON_LABELS} value={icon} onChange={setIcon} />
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-base border-2 border-border bg-secondary-background">
              <Icon className="size-5" aria-hidden="true" />
            </span>
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
            <Checkbox checked={isActive} onCheckedChange={setIsActive} />
            Bisa dipilih untuk kampanye baru
          </label>
          <DialogFooter>
            <Button variant="neutral" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <LoadingButton type="submit" loading={saving}>
              Simpan Kategori
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
