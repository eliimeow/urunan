"use client";

import { Ban, Clock, Gavel, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Field } from "@/components/common/form";
import { LoadingState } from "@/components/common/Loading";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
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
        <div className="mt-5 space-y-3 rounded-base border-2 border-border bg-background p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-danger font-heading uppercase">{tagLabel(suspension.tag)}</Badge>
            {suspension.is_permanent && <Badge className="bg-secondary-background font-heading uppercase">Permanen</Badge>}
          </div>
          <div>
            <p className="text-xs uppercase">Pesan dari admin</p>
            <p className="mt-1 whitespace-pre-line">{suspension.reason}</p>
          </div>
          <p className="text-sm">
            Disuspend oleh <strong>{suspension.suspended_by ?? "admin"}</strong> pada {formatDateTime(suspension.suspended_at)}
          </p>
        </div>
      ) : (
        <p className="mt-5 text-sm">Alasan suspend tidak tercatat. Hubungi admin Urunan untuk informasi lebih lanjut.</p>
      )}

      <h2 className="mt-8 flex items-center gap-2 text-xl">
        <Gavel className="size-5" aria-hidden="true" /> Banding
      </h2>

      {view.appeals.length > 0 && (
        <ul className="mt-3 space-y-3">
          {view.appeals.map((appeal) => (
            <li key={appeal.id} className="rounded-base border-2 border-border bg-background p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={appeal.status} />
                <span>{formatDateTime(appeal.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-line">“{appeal.message}”</p>
              {appeal.admin_response && (
                <p className="mt-2 border-t-2 border-border pt-2">
                  <strong>Jawaban admin:</strong> {appeal.admin_response}
                </p>
              )}
              {appeal.status === "pending" && (
                <WithdrawButton id={appeal.id} onDone={setView} />
              )}
            </li>
          ))}
        </ul>
      )}

      <AppealSection view={view} onChange={setView} />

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
      <Card>
        <CardContent>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-base border-2 border-border bg-danger">
              <ShieldAlert className="size-6" aria-hidden="true" />
            </span>
            <h1 className="text-2xl">Status Akun</h1>
          </div>
          {children}
        </CardContent>
      </Card>
    </div>
  );
}

function WithdrawButton({ id, onDone }: { id: number; onDone: (view: SuspensionView) => void }) {
  const [loading, setLoading] = useState(false);

  async function withdraw() {
    const confirmed = await confirmAction({
      title: "Tarik banding ini?",
      description: "Banding dibatalkan dan Anda bisa mengajukannya lagi dengan penjelasan baru.",
      confirmLabel: "Tarik Banding",
      destructive: true,
    });
    if (confirmed === null) return;

    setLoading(true);
    try {
      const { message, ...next } = await withdrawAppeal(id);
      toast.add({ type: "success", title: "Berhasil", description: message });
      onDone(next);
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal menarik banding.") });
      setLoading(false);
    }
  }

  return (
    <LoadingButton variant="neutral" size="xs" className="mt-3" loading={loading} onClick={withdraw}>
      Tarik Banding
    </LoadingButton>
  );
}

function AppealSection({ view, onChange }: { view: SuspensionView; onChange: (view: SuspensionView) => void }) {
  const [message, setMessage] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [sending, setSending] = useState(false);

  if (!view.can_appeal) {
    const notice = {
      permanent: { icon: Ban, text: "Suspend ini permanen, sehingga Anda tidak dapat mengajukan banding lagi." },
      pending: { icon: Clock, text: "Banding Anda sedang menunggu keputusan admin. Cek kembali halaman ini nanti." },
      cooldown: {
        icon: Clock,
        text: `Banding Anda baru saja ditolak. Anda dapat mengajukan banding lagi pada ${formatDateTime(view.appeal_available_at)}.`,
      },
      unknown: { icon: Ban, text: "Akun ini tidak dapat mengajukan banding. Hubungi admin Urunan." },
    }[view.appeal_block ?? "unknown"];
    const Icon = notice.icon;

    return (
      <p className="mt-4 flex items-start gap-2 text-sm">
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {notice.text}
      </p>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) {
      setFieldError("Alasan banding minimal 10 karakter.");
      return;
    }
    setFieldError(undefined);

    setSending(true);
    try {
      const { message: notice, ...next } = await submitAppeal(message.trim());
      toast.add({ type: "success", title: "Berhasil", description: notice });
      setMessage("");
      onChange(next);
    } catch (err) {
      setFieldError(err instanceof ApiError && err.fieldErrors.message ? err.fieldErrors.message : getErrorMessage(err, "Gagal mengajukan banding."));
    }
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
      <Field label="Jelaskan mengapa suspend ini perlu ditinjau" error={fieldError}>
        <Textarea
          rows={5}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Sampaikan penjelasan dan bukti yang mendukung..."
          aria-invalid={Boolean(fieldError)}
        />
      </Field>
      <LoadingButton type="submit" loading={sending}>
        Ajukan Banding
      </LoadingButton>
    </form>
  );
}
