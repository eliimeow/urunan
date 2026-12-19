import { FileText, X, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge, type Status } from "@/components/common/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
import { cn } from "@/lib/utils";
import type { CampaignSuspension } from "@/types";

interface DetailDialogProps {
  title: ReactNode;
  description: ReactNode;
  icon: LucideIcon;
  /** Warna kop, berbeda tiap menu agar mudah dikenali; misalnya "bg-info". */
  tone: string;
  status?: Status;
  onClose: () => void;
  /** Sedang mengirim data, jadi dialog tidak bisa ditutup dulu. */
  busy?: boolean;
  /** Tombol keputusan di kaki dialog. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Kerangka dialog info: detail baris daftar (DataRow), atau form dengan tombol kirim di `actions`. */
export function DetailDialog({ title, description, icon: Icon, tone, status, onClose, busy = false, actions, children }: DetailDialogProps) {
  // Induk melepas dialog ini di onClose, jadi panggil setelah animasi tutup selesai
  const [open, setOpen] = useState(true);

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)} onOpenChangeComplete={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 motion-safe:data-open:animate-[dialog-pop_750ms]! motion-safe:data-closed:animate-[dialog-drop_600ms_forwards]! sm:max-w-3xl"
      >
        <div className={cn("flex items-start gap-3 border-b-2 border-border p-4 sm:gap-4 sm:p-5", tone)}>
          <span className="hidden size-14 shrink-0 items-center justify-center rounded-base border-2 border-border bg-secondary-background shadow-shadow motion-safe:animate-[icon-pop_630ms_cubic-bezier(0.34,1.56,0.64,1)_340ms_backwards] sm:flex">
            <Icon className="size-7" aria-hidden="true" />
          </span>
          <DialogHeader className="min-w-0 flex-1 text-left">
            <DialogTitle className="text-xl leading-snug break-words sm:text-2xl">{title}</DialogTitle>
            <div className="flex flex-wrap items-center gap-2">
              <DialogDescription className="rounded-base border-2 border-border bg-secondary-background px-2 py-0.5 text-xs font-heading">
                {description}
              </DialogDescription>
              {status && <StatusBadge status={status} />}
            </div>
          </DialogHeader>
          <DialogClose
            aria-label="Tutup"
            className={cn(buttonVariants({ variant: "neutral", size: "icon" }), "shrink-0 bg-danger hover:bg-danger-strong hover:text-white")}
          >
            <X className="size-5" strokeWidth={3} aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="stagger-children space-y-5 overflow-y-auto bg-grid p-4 sm:p-5">{children}</div>

        {actions && <DialogFooter className="border-t-2 border-border bg-secondary-background p-4">{actions}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

interface SectionProps {
  title: string;
  icon: LucideIcon;
  /** Warna pita judul. */
  tone?: string;
  children: ReactNode;
}

/** Panel berbingkai dengan pita judul. Isinya InfoGrid, TextBlock, atau elemen dengan jarak sendiri. */
export function Section({ title, icon: Icon, tone = "bg-main", children }: SectionProps) {
  return (
    <section className="overflow-hidden rounded-base border-2 border-border bg-secondary-background shadow-shadow">
      <h3 className={cn("flex items-center gap-2 border-b-2 border-border px-4 py-2 text-base", tone)}>
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Data dalam kotak-kotak dua kolom. Garis di antaranya berasal dari latar hitam yang terlihat di celah. */
export function InfoGrid({ children }: { children: ReactNode }) {
  return <dl className="grid gap-0.5 bg-border sm:grid-cols-2">{children}</dl>;
}

/** `wide` memenuhi satu baris: untuk isi panjang, atau agar jumlah kotaknya genap. */
export function Info({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 bg-secondary-background px-4 py-3", wide && "sm:col-span-2")}>
      <dt className="text-xs">{label}</dt>
      <dd className="mt-1 font-heading break-words whitespace-pre-line">{children}</dd>
    </div>
  );
}

/** Tulisan panjang dari pengguna atau admin. */
export function TextBlock({ children }: { children: ReactNode }) {
  return <p className="p-4 leading-relaxed break-words whitespace-pre-line">{children}</p>;
}

/** Suspend yang sedang berlaku pada akun atau kampanye. */
export function SuspensionAlert({ suspension }: { suspension: CampaignSuspension }) {
  return (
    <Alert tone="error" className="mt-0 shadow-shadow" title={`Disuspend: ${tagLabel(suspension.tag)}${suspension.is_permanent ? " (permanen)" : ""}`}>
      <p className="whitespace-pre-line">{suspension.reason}</p>
      <p>
        Oleh {suspension.admin?.name ?? "admin"} pada {formatDateTime(suspension.created_at)}
      </p>
    </Alert>
  );
}

/** File privat dengan tombol untuk membukanya di tab baru. */
export function FileRow({ label, onOpen }: { label: string; onOpen: () => Promise<void> }) {
  const [opening, setOpening] = useState(false);

  async function open() {
    setOpening(true);
    try {
      await onOpen();
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Dokumen gagal dibuka.") });
    }
    setOpening(false);
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-base border-2 border-border bg-background p-3 text-sm">
      <span className="flex min-w-0 items-center gap-2">
        <FileText className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 font-heading break-words">{label}</span>
      </span>
      <LoadingButton size="xs" variant="neutral" loading={opening} onClick={open}>
        Buka
      </LoadingButton>
    </li>
  );
}
