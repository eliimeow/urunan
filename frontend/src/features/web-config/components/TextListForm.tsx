import { Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { EmptyNote } from "@/components/common/EmptyNote";
import { Field, INVALID_CLASS, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { runAction } from "@/lib/run-action";
import type { Term } from "@/types";
import { moved, OrderButtons } from "./OrderButtons";

interface TextListFormProps {
  initial: Term[];
  /** Nama daftarnya, misalnya "FAQ". */
  name: string;
  titleLabel: string;
  bodyLabel: string;
  description: string;
  emptyText: string;
  /** Kedua batas harus sama dengan request-nya di backend. */
  maxItems: number;
  maxBody: number;
  onSave: (items: Term[]) => ReturnType<Parameters<typeof runAction>[0]>;
}

/** Editor daftar judul dan isi yang bisa diurutkan; seluruh daftar disimpan sekaligus. */
export function TextListForm({
  initial,
  name,
  titleLabel,
  bodyLabel,
  description,
  emptyText,
  maxItems,
  maxBody,
  onSave,
}: TextListFormProps) {
  // Kunci tetap per baris, agar fokus dan isi tidak tertukar saat diurutkan atau dihapus
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState(() => initial.map((item, key) => ({ ...item, key })));
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);

  const setRow = (index: number, changes: Partial<Term>) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)));

  function titleError(index: number): string | undefined {
    const title = rows[index].title.trim();
    if (!title) return `${titleLabel} wajib diisi.`;
    return rows.findIndex((row) => row.title.trim() === title) < index ? `${titleLabel} ini sudah ada.` : undefined;
  }
  const bodyError = (index: number) => (rows[index].body.trim() ? undefined : `${bodyLabel} wajib diisi.`);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setChecked(true);
    if (rows.some((_, i) => titleError(i) || bodyError(i))) return;

    setSaving(true);
    await runAction(
      () => onSave(rows.map(({ title, body }) => ({ title: title.trim(), body: body.trim() }))),
      `Gagal menyimpan ${name}.`
    );
    setChecked(false);
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-sm">{description} Perubahan berlaku setelah disimpan.</p>
      {rows.length === 0 && <EmptyNote>{emptyText}</EmptyNote>}
      {rows.map((row, i) => {
        const itemName = `${titleLabel.toLowerCase()} ${i + 1}`;
        const invalidBody = checked ? bodyError(i) : undefined;
        return (
          <div key={row.key} className="space-y-4 rounded-base border-2 border-border bg-background p-4">
            <TextField
              label={`${titleLabel} ${i + 1}`}
              value={row.title}
              onChange={(title) => setRow(i, { title })}
              error={checked ? titleError(i) : undefined}
              maxLength={150}
            />
            <Field label={bodyLabel} error={invalidBody}>
              <Textarea
                rows={3}
                maxLength={maxBody}
                value={row.body}
                onChange={(e) => setRow(i, { body: e.target.value })}
                aria-invalid={Boolean(invalidBody)}
                className={invalidBody && INVALID_CLASS}
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <OrderButtons
                name={itemName}
                index={i}
                count={rows.length}
                disabled={saving}
                onMove={(to) => setRows(moved(rows, i, to))}
              />
              <Button
                variant="neutral"
                size="xs"
                aria-label={`Hapus ${itemName}`}
                disabled={saving}
                onClick={() => setRows(rows.filter((_, index) => index !== i))}
              >
                <Trash2 /> Hapus
              </Button>
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-3">
        <LoadingButton type="submit" loading={saving}>
          Simpan {name}
        </LoadingButton>
        {rows.length < maxItems && (
          <Button
            variant="neutral"
            disabled={saving}
            onClick={() => setRows([...rows, { title: "", body: "", key: nextKey.current++ }])}
          >
            <Plus /> Tambah {titleLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
