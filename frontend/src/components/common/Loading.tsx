import type { ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** Pengganti isi halaman atau kartu selama data pertama kali dimuat. */
export function LoadingState({ label = "Memuat...", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 px-4 py-12", className)}>
      <span className="flex size-16 items-center justify-center rounded-base border-2 border-border bg-main shadow-shadow">
        <Spinner className="size-8" aria-label={label} />
      </span>
      <p className="font-heading" aria-hidden="true">
        {label}
      </p>
    </div>
  );
}

/** Meredupkan isi lama dan menampilkan spinner di atasnya saat data dimuat ulang. */
export function LoadingOverlay({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <div className="relative" aria-busy={loading}>
      <div className={cn("transition-opacity", loading && "pointer-events-none opacity-40")}>{children}</div>
      {loading && (
        <div className="absolute inset-0 flex justify-center">
          <span className="sticky top-28 mt-6 flex h-fit items-center gap-2 rounded-base border-2 border-border bg-warning px-4 py-2 text-sm font-heading shadow-shadow">
            <Spinner aria-label="Memuat data" /> Memuat...
          </span>
        </div>
      )}
    </div>
  );
}
