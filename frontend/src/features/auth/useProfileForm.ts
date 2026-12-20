import { useState, type FormEvent } from "react";
import { useActionAlert } from "@/hooks/useActionAlert";
import { useFilePreview } from "@/hooks/useFilePreview";
import type { User } from "@/types";
import { updateProfile } from "./api";
import { useAuth } from "./AuthProvider";

/** Isian form profil. Dipisah dari tampilannya karena MemberCard ikut menampilkan isian yang belum disimpan. */
export function useProfileForm(user: User) {
  const { updateUser } = useAuth();
  const { alert, run } = useActionAlert();

  const [name, setName] = useState(user.name);
  const [nameError, setNameError] = useState<string>();
  const [avatar, setAvatar] = useState<File | null>(null);
  const preview = useFilePreview(avatar);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  const savedAvatar = removeAvatar ? null : user.avatar;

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

  return {
    alert,
    name,
    setName,
    nameError,
    avatar,
    setAvatar,
    savedAvatar,
    /** Foto yang akan tampil bila isian ini disimpan. `preview` baru dikosongkan setelah render, jadi `avatar` ikut diperiksa. */
    shownAvatar: (avatar && preview) ?? savedAvatar,
    discardSavedAvatar: () => setRemoveAvatar(true),
    changed: name.trim() !== user.name || avatar !== null || removeAvatar,
    saving,
    handleSubmit,
  };
}

export type ProfileFormState = ReturnType<typeof useProfileForm>;
