import { useState, type FormEvent } from "react";
import { Field, TextField } from "@/components/common/form";
import { LoadError } from "@/components/common/LoadError";
import { LoadingButton } from "@/components/common/LoadingButton";
import { FormSkeleton } from "@/components/common/skeletons";
import { Textarea } from "@/components/ui/textarea";
import { useLoad } from "@/hooks/useLoad";
import { runAction } from "@/lib/run-action";
import type { Contact } from "@/types";
import { getContact, updateContact } from "../api";
import { normalizeWhatsapp } from "../contact";

export function ContactConfig() {
  const { data, error, reload } = useLoad(getContact);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FormSkeleton />;
  return <ContactForm initial={data} />;
}

function ContactForm({ initial }: { initial: Contact }) {
  const [form, setForm] = useState({
    email: initial.email ?? "",
    whatsapp: initial.whatsapp ?? "",
    instagram: initial.instagram ?? "",
    address: initial.address ?? "",
    hours: initial.hours ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Contact, string>>>({});
  const [saving, setSaving] = useState(false);

  const setField = (key: keyof Contact) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const input = {
      email: form.email.trim(),
      whatsapp: normalizeWhatsapp(form.whatsapp),
      instagram: form.instagram.trim().replace(/^@/, ""),
      address: form.address.trim(),
      hours: form.hours.trim(),
    };
    const next = {
      email: input.email && !/^\S+@\S+\.\S+$/.test(input.email) ? "Format email tidak valid." : undefined,
      whatsapp:
        input.whatsapp && !/^62\d{8,13}$/.test(input.whatsapp) ? "Isi nomor Indonesia, misalnya 0812 3456 7890." : undefined,
      instagram:
        input.instagram && !/^[\w.]{1,30}$/.test(input.instagram) ? "Isi nama penggunanya saja, tanpa alamat situs." : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setForm(input);
    setSaving(true);
    await runAction(
      () =>
        updateContact({
          email: input.email || null,
          whatsapp: input.whatsapp || null,
          instagram: input.instagram || null,
          address: input.address || null,
          hours: input.hours || null,
        }),
      "Gagal menyimpan kontak."
    );
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-base border-2 border-border bg-background p-4">
      <p className="text-sm">Tampil di footer semua halaman dan halaman Kontak. Kolom yang kosong tidak ditampilkan.</p>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <TextField label="Email" type="email" value={form.email} onChange={setField("email")} error={errors.email} maxLength={120} />
        <TextField
          label="WhatsApp"
          type="tel"
          placeholder="0812 3456 7890"
          value={form.whatsapp}
          onChange={setField("whatsapp")}
          error={errors.whatsapp}
          maxLength={25}
        />
        <TextField
          label="Instagram"
          placeholder="@namapengguna"
          value={form.instagram}
          onChange={setField("instagram")}
          error={errors.instagram}
          maxLength={100}
        />
        <TextField
          label="Jam layanan"
          placeholder="Senin sampai Jumat, 09.00 sampai 17.00 WIB"
          value={form.hours}
          onChange={setField("hours")}
          maxLength={100}
        />
        <Field label="Alamat" className="sm:col-span-2">
          <Textarea rows={2} maxLength={250} value={form.address} onChange={(e) => setField("address")(e.target.value)} />
        </Field>
      </div>
      <LoadingButton type="submit" loading={saving}>
        Simpan Kontak
      </LoadingButton>
    </form>
  );
}
