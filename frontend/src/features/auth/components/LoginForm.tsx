"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Reveal } from "@/components/common/Reveal";
import { Tabs } from "@/components/common/Tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { safeNext, setGoogleNext } from "@/lib/login-redirect";
import { setAppealToken } from "@/lib/token-storage";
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
  google: "Login dengan Google gagal. Silakan coba lagi.",
};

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
  const next = safeNext(searchParams.get("next"));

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
      toast.add({
        type: "success",
        title: mode === "login" ? "Berhasil masuk" : "Akun berhasil dibuat",
        description: "Selamat datang di Urunan!",
      });
      router.push(next);
    } catch (err) {
      // Akun disuspend: lanjut ke halaman yang menjelaskan alasannya dan menyediakan banding
      if (err instanceof ApiError && err.data.code === "account_suspended" && typeof err.data.appeal_token === "string") {
        setAppealToken(err.data.appeal_token);
        router.push("/suspended");
        return;
      }
      setError(getErrorMessage(err, "Terjadi kesalahan"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-160px)] max-w-md items-center px-4 py-10">
      <Reveal from="scale" step={0} className="w-full">
        <Card className="w-full">
          <CardContent>
            <div className="mb-6">
              <Tabs items={MODES} value={mode} onChange={handleModeChange} fullWidth />
            </div>

            {/* key: judul masuk dari arah tab yang baru dipilih */}
            <Reveal key={mode} from={mode === "login" ? "left" : "right"} step={1}>
              <h1 className="text-2xl">{copy.title}</h1>
              <p className="mt-1 text-sm">{copy.subtitle}</p>
            </Reveal>

            {error && (
              <Alert tone="error" onDismiss={() => setError(null)}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === "register" && (
                <Reveal from="below" step={0} className="space-y-4">
                  <TextField
                    label="Nama Lengkap"
                    type="text"
                    required
                    value={name}
                    onChange={setName}
                    placeholder="Contoh: Siti Aminah"
                  />
                  <TextField
                    label="No. HP / WhatsApp (opsional)"
                    type="tel"
                    value={phone}
                    onChange={setPhone}
                    placeholder="0812xxxxxxxx"
                  />
                </Reveal>
              )}
              <TextField
                label="Email"
                type="email"
                required
                value={email}
                onChange={setEmail}
                placeholder="nama@email.com"
              />
              <TextField
                label="Password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={setPassword}
                placeholder="Minimal 8 karakter"
              />

              <LoadingButton type="submit" loading={loading} className="w-full">
                {loading ? "Memproses..." : copy.submit}
              </LoadingButton>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-0.5 flex-1 bg-border" />
              <span className="text-sm">atau</span>
              <div className="h-0.5 flex-1 bg-border" />
            </div>

            <Button
              variant="neutral"
              onClick={() => {
                setGoogleNext(next);
                window.location.href = GOOGLE_LOGIN_URL;
              }}
              className="w-full"
            >
              <img src="/images/google-logo.svg" alt="Google" className="h-5 w-5" />
              Masuk dengan Google
            </Button>

            <Reveal>
              <DemoAccounts />
            </Reveal>
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
