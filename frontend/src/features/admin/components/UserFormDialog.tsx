import { IdCard, KeyRound, UserPen, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/common/Alert";
import { DetailDialog, Section } from "@/components/common/DetailDialog";
import { Field, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { buttonVariants } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import type { AdminUser, UserInput } from "@/types";
import { createUser, updateUser } from "../api";

export const ROLE_LABELS: Record<AdminUser["role"], string> = {
  donor: "Donatur",
  student: "Mahasiswa",
  admin: "Admin",
};

/** Tombol kirimnya di kaki dialog, di luar elemen form. */
const FORM_ID = "user-form";

interface UserFormDialogProps {
  /** Pengguna yang diubah; null untuk membuat pengguna baru. */
  user: AdminUser | null;
  /** Akun yang sedang login: peran dan status aktifnya tidak boleh diubah sendiri. */
  currentUserId: number;
  onClose: () => void;
  onSaved: () => void;
}

/** Form tambah/ubah pengguna. Isi form dibuat ulang tiap dibuka, karena pemanggil memasangnya dengan `key`. */
export function UserFormDialog({ user, currentUserId, onClose, onSaved }: UserFormDialogProps) {
  const editing = user !== null;
  const isSelf = user?.id === currentUserId;

  const [form, setForm] = useState<UserInput>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    role: user?.role ?? "donor",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof UserInput>(key: K, value: UserInput[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  function validate() {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Nama minimal 2 karakter.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Format email tidak valid.";
    if (!editing && form.password.length < 8) next.password = "Password minimal 8 karakter.";
    if (editing && form.password && form.password.length < 8) next.password = "Password minimal 8 karakter.";
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clientErrors = validate();
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    setSaving(true);
    try {
      const { message } = editing ? await updateUser(user.id, payload) : await createUser(payload);
      toast.add({ type: "success", title: "Berhasil", description: message });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      } else {
        setFormError(getErrorMessage(err, "Gagal menyimpan pengguna."));
      }
    }
    setSaving(false);
  }

  return (
    <DetailDialog
      title={editing ? "Ubah Pengguna" : "Tambah Pengguna"}
      description={editing ? `Pengguna #${user.id}` : "Akun langsung terverifikasi"}
      icon={editing ? UserPen : UserPlus}
      tone="bg-accent"
      busy={saving}
      onClose={onClose}
      actions={
        <>
          <DialogClose className={buttonVariants({ variant: "neutral" })} disabled={saving}>
            Batal
          </DialogClose>
          <LoadingButton type="submit" form={FORM_ID} loading={saving}>
            {editing ? "Simpan" : "Tambah"}
          </LoadingButton>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <Alert tone="error" className="mt-0">
            {formError}
          </Alert>
        )}

        <Section title="Data Diri" icon={IdCard} tone="bg-warning">
          <div className="grid items-start gap-4 p-4 sm:grid-cols-2">
            <TextField label="Nama" value={form.name} onChange={(v) => set("name", v)} error={errors.name} maxLength={120} autoComplete="off" autoFocus wrapperClassName="sm:col-span-2" />
            <TextField label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} error={errors.email} maxLength={190} autoComplete="off" />
            <TextField label="No. Telepon (opsional)" value={form.phone} onChange={(v) => set("phone", v)} error={errors.phone} maxLength={20} />
          </div>
        </Section>

        <Section title="Akses Akun" icon={KeyRound}>
          <div className="grid items-start gap-4 p-4 sm:grid-cols-2">
            <TextField
              label={editing ? "Password Baru (opsional)" : "Password"}
              type="password"
              value={form.password}
              onChange={(v) => set("password", v)}
              error={errors.password}
              placeholder={editing ? "Kosongkan bila tidak diubah" : "Minimal 8 karakter"}
              maxLength={100}
              autoComplete="new-password"
            />
            <Field label="Peran" error={errors.role}>
              <NativeSelect
                value={form.role}
                onChange={(e) => set("role", e.target.value as UserInput["role"])}
                disabled={isSelf}
                className="w-full"
              >
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            {isSelf && <p className="text-xs sm:col-span-2">Peran akun Anda sendiri tidak dapat diubah di sini.</p>}
          </div>
        </Section>
      </form>
    </DetailDialog>
  );
}
