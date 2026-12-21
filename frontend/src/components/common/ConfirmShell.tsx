import { useState, type ReactNode } from "react";
import { ConfirmMascot, MascotHand } from "@/components/common/illustrations";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

/** `danger` untuk aksi yang sulit dibatalkan, `question` untuk konfirmasi biasa. */
export type ConfirmTone = "danger" | "question";

interface ConfirmShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dipanggil setelah animasi tutup selesai. */
  onClosed?: () => void;
  tone: ConfirmTone;
  /** Hasil akhirnya; menentukan animasi tutup: melesat bila disetujui, menggeleng bila batal. */
  confirmed: boolean;
  title: ReactNode;
  description: ReactNode;
  /** Isi tambahan dan `ConfirmActions`. */
  children: ReactNode;
}

/**
 * Kerangka semua dialog konfirmasi. Sengaja berbeda dari dialog info (DetailDialog): kotaknya memantul
 * dari tengah, dan maskot rambu mengintip dari baliknya sambil bereaksi pada tombol yang disorot.
 */
export function ConfirmShell({ open, onOpenChange, onClosed, tone, confirmed, title, description, children }: ConfirmShellProps) {
  const [nudging, setNudging] = useState(false);
  const danger = tone === "danger";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange} onOpenChangeComplete={(isOpen) => !isOpen && onClosed?.()}>
      <AlertDialogContent
        // Klik di luar tidak menutup dialog; getaran memberi tahu bahwa pilihannya ada di tombol
        onOverlayClick={() => setNudging(true)}
        className={cn(
          "top-[calc(50%+1.75rem)] block border-0 bg-transparent p-0 shadow-none sm:max-w-md motion-safe:data-open:animate-[confirm-boing_620ms]!",
          confirmed
            ? "motion-safe:data-closed:animate-[confirm-launch_480ms_forwards]!"
            : "motion-safe:data-closed:animate-[confirm-decline_460ms_forwards]!"
        )}
      >
        <div className={cn(nudging && "confirm-nudge")} onAnimationEnd={(e) => e.animationName === "confirm-nudge" && setNudging(false)}>
          <div className="absolute inset-x-0 -top-17 flex justify-center" aria-hidden="true">
            <ConfirmMascot tone={tone} className="w-28 confirm-peek" />
          </div>

          <div className="relative flex max-h-[calc(100dvh-7rem)] flex-col rounded-base border-4 border-border bg-secondary-background shadow-shadow">
            <div className="pointer-events-none absolute -top-3.5 left-1/2 z-10 flex w-36 -translate-x-1/2 justify-between" aria-hidden="true">
              <MascotHand tone={tone} className="w-7 confirm-grip" />
              <MascotHand tone={tone} className="w-7 confirm-grip" />
            </div>
            {/* Pita peringatan yang berjalan */}
            <div className={cn("h-5 shrink-0 overflow-clip border-b-4 border-border", danger ? "bg-warning" : "bg-info")} aria-hidden="true">
              <div className={cn("h-full w-[calc(100%+34px)] confirm-tape", danger ? "text-foreground" : "text-secondary-background")} />
            </div>

            <div className="min-h-0 space-y-5 overflow-y-auto p-5 sm:p-6">
              <div className="space-y-2 text-center">
                <AlertDialogTitle className="text-xl leading-snug text-balance break-words sm:text-2xl">{title}</AlertDialogTitle>
                <AlertDialogDescription className="text-pretty">{description}</AlertDialogDescription>
              </div>
              {children}
            </div>
          </div>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Dua pilihan sama lebar. Beri `data-choice="no"` dan `data-choice="yes"` pada tombolnya agar maskot bereaksi. */
export function ConfirmActions({ children }: { children: ReactNode }) {
  // wrap-reverse: di layar sempit, tombol setuju berada di atas
  return <div className="flex flex-wrap-reverse gap-3 pr-1 pb-1 *:flex-1">{children}</div>;
}
