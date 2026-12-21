"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingState } from "@/components/common/Loading";
import { Reveal } from "@/components/common/Reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AppealPanel } from "@/features/suspension/components/AppealPanel";
import { SuspensionDetails } from "@/features/suspension/components/SuspensionDetails";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { getAppealToken, setAppealToken } from "@/lib/token-storage";
import type { SuspensionView } from "@/types";
import { getSuspension, submitAppeal, withdrawAppeal } from "../api";

/** Halaman untuk akun yang disuspend: alasan, tag, admin pelaku, dan banding. */
export function SuspendedNotice() {
  const [view, setView] = useState<SuspensionView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  const load = useCallback(async () => {
    if (!getAppealToken()) {
      setExpired(true);
      return;
    }
    try {
      setView(await getSuspension());
    } catch (err) {
      // Token banding berlaku 1 jam; setelah itu harus masuk lagi
      if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 404)) {
        setAppealToken(null);
        setExpired(true);
      } else {
        setError(getErrorMessage(err, "Gagal memuat informasi suspend."));
      }
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(text: string, files: File[]) {
    const { message, ...next } = await submitAppeal(text, files);
    setView(next);
    return message;
  }

  async function handleWithdraw(appealId: number) {
    const { message, ...next } = await withdrawAppeal(appealId);
    setView(next);
    return message;
  }

  if (expired) {
    return (
      <Shell>
        <Alert tone="info" className="mt-0">
          Sesi halaman ini sudah berakhir. Silakan masuk lagi untuk melihat status akun Anda.
        </Alert>
        <Link href="/login" className={`${buttonVariants()} mt-4`}>
          Ke Halaman Masuk
        </Link>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell>
        <Alert tone="error" className="mt-0">
          {error}
        </Alert>
        <Button className="mt-4" variant="neutral" onClick={() => { setError(null); load(); }}>
          Coba lagi
        </Button>
      </Shell>
    );
  }

  if (!view) {
    return (
      <Shell>
        <LoadingState label="Memuat informasi akun..." />
      </Shell>
    );
  }

  const { suspension } = view;

  return (
    <Shell>
      <Alert tone="error" title="Akun Anda disuspend" className="mt-0">
        Anda tidak dapat menggunakan Urunan selama akun ini disuspend.
      </Alert>

      {suspension ? (
        <SuspensionDetails suspension={suspension} />
      ) : (
        <p className="mt-5 text-sm">Alasan suspend tidak tercatat. Hubungi admin Urunan untuk informasi lebih lanjut.</p>
      )}

      <AppealPanel view={view} onSubmit={handleSubmit} onWithdraw={handleWithdraw} />

      <div className="mt-8">
        <Link href="/" className={buttonVariants({ variant: "neutral" })}>
          Kembali ke Beranda
        </Link>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Reveal>
        <Card>
          <CardContent>
            <div className="mb-5 flex items-center gap-3">
              <Reveal as="span" from="scale" className="flex size-12 items-center justify-center rounded-base border-2 border-border bg-danger">
                <ShieldAlert className="size-6" aria-hidden="true" />
              </Reveal>
              <Reveal as="h1" from="left" className="text-2xl">
                Status Akun
              </Reveal>
            </div>
            {children}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
