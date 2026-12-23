"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState, type ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { Asterisk, Underlined } from "@/components/common/Decor";
import { PasswordField, TextField } from "@/components/common/form";
import { FingerprintPad, LoginLock, StudentCard } from "@/components/common/illustrations";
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

type Mode = "login" | "register";

const MODES: { value: Mode; label: string }[] = [
  { value: "login", label: "Masuk" },
  { value: "register", label: "Daftar Akun" },
];

const COPY: Record<Mode, { title: ReactNode; subtitle: string; submit: string }> = {
  login: {
    title: <>Selamat datang <Underlined className="text-warning">kembali</Underlined></>,
    subtitle: "Masuk untuk berdonasi atau mengelola kampanye mahasiswa.",
    submit: "Masuk",
  },
  register: {
    title: <>Buat akun <Underlined className="text-warning">Urunan</Underlined></>,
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
  const { user, loginWithToken } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  /** Fokus ada di kolom password, termasuk tombol matanya. */
  const [atPassword, setAtPassword] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    REDIRECT_ERRORS[searchParams.get("error") ?? ""] ?? null
  );

  const copy = COPY[mode];
  const shy = atPassword && !passwordVisible;
  // Sudah masuk, tetapi halaman tujuannya masih dimuat
  const redirecting = user !== null;
  const next = safeNext(searchParams.get("next"));

  // Berlaku juga bagi yang ternyata masih masuk, misalnya setelah server sempat tidak bisa dihubungi
  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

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
    <section className="relative isolate overflow-hidden bg-main bg-grid">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden min-[1400px]:block">
        <StudentCard className="absolute -top-2 right-8 w-28" />
        <FingerprintPad className="absolute bottom-12 left-8 w-28 -rotate-12" />
      </div>

      <div className="mx-auto grid min-h-[calc(100vh-68px)] max-w-6xl content-center items-center gap-x-16 px-4 pt-8 pb-14 lg:grid-cols-2 lg:py-14">
        <div className="text-center lg:text-left">
          {/* key: judul masuk dari arah tab yang baru dipilih */}
          <Reveal key={mode} from={mode === "login" ? "left" : "right"} step={0}>
            <h1 className="text-3xl tracking-tight sm:text-4xl lg:text-5xl">{copy.title}</h1>
            <p className="mx-auto mt-6 max-w-md text-sm lg:mx-0 lg:mt-8 lg:text-base">{copy.subtitle}</p>
          </Reveal>
          <Reveal from="below" step={2} className="mt-10 hidden lg:block">
            <LoginLock shy={shy} className="w-full max-w-md" />
          </Reveal>
        </div>

        <Reveal from="scale" step={1} className="relative mx-auto mt-4 w-full max-w-md lg:mt-0">
          <LoginLock shy={shy} className="mx-auto w-44 lg:hidden" />
          <Asterisk className="absolute -top-9 -right-7 hidden size-20 decor-dial text-highlight lg:block" />
          <Asterisk className="absolute -bottom-8 -left-8 hidden size-16 decor-dial text-info [animation-delay:-3.5s] lg:block" />
          <Card className="relative w-full">
            <CardContent>
              <Tabs items={MODES} value={mode} onChange={handleModeChange} fullWidth />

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
                      maxLength={120}
                      value={name}
                      onChange={setName}
                      placeholder="Contoh: Siti Aminah"
                    />
                    <TextField
                      label="No. HP / WhatsApp (opsional)"
                      type="tel"
                      maxLength={20}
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
                  maxLength={190}
                  value={email}
                  onChange={setEmail}
                  placeholder="nama@email.com"
                />
                <div onFocus={() => setAtPassword(true)} onBlur={() => setAtPassword(false)}>
                  <PasswordField
                    label="Password"
                    required
                    minLength={8}
                    maxLength={mode === "register" ? 100 : undefined}
                    value={password}
                    onChange={setPassword}
                    onVisibleChange={(visible) => {
                      setPasswordVisible(visible);
                      // Safari tidak memindahkan fokus ke tombol yang diklik
                      setAtPassword(true);
                    }}
                    placeholder="Minimal 8 karakter"
                  />
                </div>

                <LoadingButton type="submit" loading={loading || redirecting} className="w-full">
                  {redirecting ? "Membuka halaman..." : loading ? "Memproses..." : copy.submit}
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
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </section>
  );
}
