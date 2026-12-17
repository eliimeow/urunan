import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/common/Alert";
import { Field, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useActionAlert } from "@/hooks/useActionAlert";
import type { User } from "@/types";
import { updateProfile } from "../api";
import { useAuth } from "../AuthProvider";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ROLE_LABELS: Record<User["role"], string> = { donor: "Donatur", student: "Mahasiswa", admin: "Admin" };

export function ProfileForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const { alert, run, show } = useActionAlert();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user.name);
  const [nameError, setNameError] = useState<string>();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  // Pratinjau foto yang baru dipilih; dilepas saat diganti atau halaman ditutup
  useEffect(() => {
    if (!avatar) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const shownAvatar = removeAvatar ? null : (preview ?? user.avatar);
  const changed = name.trim() !== user.name || avatar !== null || removeAvatar;

  function pickFile(file: File | null) {
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      show("error", "Foto tidak sesuai", "Gunakan foto berformat JPG, PNG, atau WebP.");
    } else if (file.size > MAX_AVATAR_BYTES) {
      show("error", "Foto terlalu besar", "Ukuran foto maksimal 2 MB.");
    } else {
      setAvatar(file);
      setRemoveAvatar(false);
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function removePhoto() {
    setAvatar(null);
    setRemoveAvatar(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError("Nama minimal 2 karakter.");
      return;
    }
    setNameError(undefined);

    setSaving(true);
    await run(async () => {
      const { message, user: updated } = await updateProfile({ name: trimmed, avatar, removeAvatar });
      updateUser(updated);
      setAvatar(null);
      setRemoveAvatar(false);
      setName(updated.name);
      return { message };
    }, "Gagal menyimpan profil.");
    setSaving(false);
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {alert}

          <div className="flex flex-wrap items-center gap-5">
            <UserAvatar name={name || user.name} src={shownAvatar} className="size-24" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => fileRef.current?.click()}>
                  <Camera /> {shownAvatar ? "Ganti Foto" : "Pilih Foto"}
                </Button>
                {shownAvatar && (
                  <Button type="button" variant="neutral" size="sm" onClick={removePhoto}>
                    <Trash2 /> Hapus
                  </Button>
                )}
              </div>
              <p className="text-xs">JPG, PNG, atau WebP. Maksimal 2 MB.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label="Foto profil"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>

          <TextField
            label="Nama"
            value={name}
            onChange={setName}
            error={nameError}
            maxLength={120}
            autoComplete="name"
          />

          <Field label="Email">
            <Input value={user.email} readOnly disabled />
          </Field>

          <div className="flex items-center gap-2 text-sm">
            Peran: <Badge className="bg-warning uppercase">{ROLE_LABELS[user.role]}</Badge>
          </div>

          <LoadingButton type="submit" loading={saving} disabled={!changed}>
            Simpan Perubahan
          </LoadingButton>
        </form>
      </CardContent>
    </Card>
  );
}
