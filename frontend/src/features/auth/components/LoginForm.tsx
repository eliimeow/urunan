"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Tabs } from "@/components/ui/Tabs";
import { TextField } from "@/components/ui/form";
import { getErrorMessage } from "@/lib/errors";
import { useAuth } from "../AuthProvider";
import { GOOGLE_LOGIN_URL, login, register } from "../api";
import { DemoAccounts } from "./DemoAccounts";

type Mode = "login" | "register";

const MODES: { value: Mode; label: string }[] = [
  { value: "login", label: "Masuk" },
  { value: "register", label: "Daftar Akun" },
];

const COPY: Record<Mode, { title: string; subtitle: string; submit: string }> = {
  login: {
    title: "Selamat datang kembali",
    subtitle: "Masuk untuk berdonasi atau mengelola kampanye mahasiswa.",
    submit: "Masuk",
  },
  register: {
    title: "Buat akun Urunan",
    subtitle: "Daftar sebagai donatur atau ajukan verifikasi mahasiswa setelah masuk.",
    submit: "Daftar Sekarang",
  },
};

/** Kode error yang dikirim backend lewat ?error= setelah login Google. */
const REDIRECT_ERRORS: Record<string, string> = {
  banned: "Akun ini dinonaktifkan oleh admin.",
  google: "Login dengan Google gagal. Silakan coba lagi.",
};

const authInputClass =
  "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithToken } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    REDIRECT_ERRORS[searchParams.get("error") ?? ""] ?? null
  );

  const copy = COPY[mode];

  function handleModeChange(nextMode: Mode) {
    setMode(nextMode);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { token } =
        mode === "login"
          ? await login({ email, password })
          : await register({ name, email, phone, password });

      await loginWithToken(token);
      router.push(searchParams.get("next") || "/dashboard");
    } catch (err) {
      setError(getErrorMessage(err, "Terjadi kesalahan"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-160px)] max-w-md items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
          <Tabs items={MODES} value={mode} onChange={handleModeChange} variant="auth" />
        </div>

        <h1 className="text-xl font-bold text-slate-900">{copy.title}</h1>
        <p className="mt-1 text-xs text-slate-500">{copy.subtitle}</p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === "register" && (
            <>
              <TextField
                label="Nama Lengkap"
                type="text"
                required
                value={name}
                onChange={setName}
                placeholder="Contoh: Siti Aminah"
                className={authInputClass}
              />
              <TextField
                label="No. HP / WhatsApp (opsional)"
                type="tel"
                value={phone}
                onChange={setPhone}
                placeholder="0812xxxxxxxx"
                className={authInputClass}
              />
            </>
          )}
          <TextField
            label="Email"
            type="email"
            required
            value={email}
            onChange={setEmail}
            placeholder="nama@email.com"
            className={authInputClass}
          />
          <TextField
            label="Password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={setPassword}
            placeholder="Minimal 8 karakter"
            className={authInputClass}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
          >
            {loading ? "Memproses..." : copy.submit}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs text-slate-400">atau</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={() => {
            window.location.href = GOOGLE_LOGIN_URL;
          }}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <img src="/images/google-logo.svg" alt="Google" className="h-5 w-5" />
          Masuk dengan Google
        </button>

        <DemoAccounts />
      </div>
    </div>
  );
}
