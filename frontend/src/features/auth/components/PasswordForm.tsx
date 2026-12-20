import { useState, type FormEvent } from "react";
import { PasswordField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { ApiError } from "@/lib/errors";
import { runAction } from "@/lib/run-action";
import type { User } from "@/types";
import { updatePassword, type PasswordInput } from "../api";
import { useAuth } from "../AuthProvider";

type Errors = Partial<Record<keyof PasswordInput, string>>;

const EMPTY: PasswordInput = { current_password: "", password: "", password_confirmation: "" };

function validate(input: PasswordInput, hasPassword: boolean): Errors {
  const errors: Errors = {};
  if (hasPassword && !input.current_password) errors.current_password = "Password saat ini wajib diisi.";
  if (input.password.length < 8) errors.password = "Password baru minimal 8 karakter.";
  if (input.password_confirmation !== input.password) errors.password_confirmation = "Konfirmasi tidak sama dengan password baru.";
  return errors;
}

/** Akun yang hanya masuk lewat Google belum punya password, jadi tidak dimintai password saat ini. */
export function PasswordForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const [input, setInput] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const field = (key: keyof PasswordInput) => ({
    maxLength: 100,
    value: input[key],
    error: errors[key],
    onChange: (value: string) => setInput((current) => ({ ...current, [key]: value })),
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = validate(input, user.has_password);
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) return;

    setSaving(true);
    await runAction(async () => {
      try {
        const result = await updatePassword(input);
        updateUser(result.user);
        setInput(EMPTY);
        return result;
      } catch (err) {
        if (err instanceof ApiError) {
          setErrors(err.fieldErrors);
          // Data di tab ini bisa usang, misalnya password dibuat di tab lain: tampilkan kolom yang diminta server
          if (err.fieldErrors.current_password) updateUser({ ...user, has_password: true });
        }
        throw err;
      }
    }, "Gagal menyimpan password. Silakan coba lagi.");
    setSaving(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-base border-2 border-border bg-secondary-background p-4"
    >
      <div>
        <h3 className="text-lg">{user.has_password ? "Reset Password" : "Buat Password"}</h3>
        <p className="mt-1 text-sm">
          {user.has_password
            ? "Setelah password diganti, perangkat lain yang masih masuk akan dikeluarkan."
            : "Akun Anda masuk lewat Google dan belum punya password. Buat password agar bisa masuk dengan email juga."}
        </p>
      </div>
      {/* Memberi tahu pengelola password akun mana yang diperbarui */}
      <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
      {user.has_password && (
        <PasswordField label="Password saat ini" autoComplete="current-password" {...field("current_password")} />
      )}
      <PasswordField label="Password baru" autoComplete="new-password" placeholder="Minimal 8 karakter" {...field("password")} />
      <PasswordField label="Ulangi password baru" autoComplete="new-password" {...field("password_confirmation")} />
      <LoadingButton type="submit" loading={saving}>
        {user.has_password ? "Reset Password" : "Buat Password"}
      </LoadingButton>
    </form>
  );
}
