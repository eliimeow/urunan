import { Eraser } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Field, INVALID_CLASS, TextField } from "@/components/common/form";
import { LoadError } from "@/components/common/LoadError";
import { LoadingButton } from "@/components/common/LoadingButton";
import { FormSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useLoad } from "@/hooks/useLoad";
import { linkError } from "@/lib/href";
import { runAction } from "@/lib/run-action";
import type { Announcement } from "@/types";
import { getAnnouncement, updateAnnouncement } from "../api";
import { LinkFields, OptionField } from "./LinkFields";

const TONE_LABELS: Record<Announcement["tone"], string> = {
  info: "Informasi (biru)",
  success: "Kabar baik (hijau)",
  warning: "Perhatian (kuning)",
  error: "Gangguan (merah)",
};

export function AnnouncementConfig() {
  const { data, error, reload } = useLoad(getAnnouncement);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FormSkeleton />;
  return <AnnouncementForm initial={data} />;
}

/** Isi yang dikosongkan tombol Bersihkan; status tampilnya sengaja tidak ikut berubah. */
const EMPTY_CONTENT = { tone: "info", message: "", link_label: "", target: "internal", href: "" } as const;

function AnnouncementForm({ initial }: { initial: Announcement }) {
  const [form, setForm] = useState({
    ...initial,
    message: initial.message ?? "",
    link_label: initial.link_label ?? "",
    href: initial.href ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<"message" | "link_label" | "href", string>>>({});
  const [saving, setSaving] = useState(false);

  const set = (changes: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...changes }));

  function clear() {
    set(EMPTY_CONTENT);
    setErrors({});
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const message = form.message.trim();
    const linkLabel = form.link_label.trim();
    const href = form.href.trim();
    const hasLink = Boolean(linkLabel || href);
    const next = {
      message: form.is_active && !message ? "Isi pengumuman wajib diisi sebelum ditampilkan." : undefined,
      link_label: hasLink && !linkLabel ? "Teks tautan wajib diisi." : undefined,
      href: hasLink ? linkError(form.target, href) : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    await runAction(
      () => updateAnnouncement({ ...form, message: message || null, link_label: linkLabel || null, href: href || null }),
      "Gagal menyimpan pengumuman."
    );
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-base border-2 border-border bg-background p-4">
      <p className="text-sm">Pita di atas semua halaman, misalnya untuk jadwal pemeliharaan atau kampanye darurat.</p>
      <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Checkbox checked={form.is_active} onCheckedChange={(checked) => set({ is_active: checked })} />
        Tampilkan pengumuman
      </label>
      <Field label="Isi pengumuman" error={errors.message}>
        <Textarea
          rows={2}
          maxLength={200}
          value={form.message}
          onChange={(e) => set({ message: e.target.value })}
          aria-invalid={Boolean(errors.message)}
          className={errors.message && INVALID_CLASS}
        />
      </Field>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <OptionField label="Jenis" labels={TONE_LABELS} value={form.tone} onChange={(tone) => set({ tone })} />
        <TextField
          label="Teks tautan (opsional)"
          value={form.link_label}
          onChange={(link_label) => set({ link_label })}
          error={errors.link_label}
          maxLength={30}
        />
        <LinkFields target={form.target} href={form.href} onChange={set} error={errors.href} />
      </div>
      <div className="flex flex-wrap gap-3">
        <LoadingButton type="submit" loading={saving}>
          Simpan Pengumuman
        </LoadingButton>
        <Button variant="neutral" onClick={clear} disabled={saving}>
          <Eraser /> Bersihkan
        </Button>
      </div>
    </form>
  );
}
