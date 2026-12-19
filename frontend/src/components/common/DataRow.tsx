import { useState, type ReactNode } from "react";
import { Hint } from "@/components/common/Hint";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge, type Status } from "@/components/common/StatusBadge";
import { cn } from "@/lib/utils";

/**
 * Kotak satu baris yang terangkat saat hover. Hover dibaca dari pembungkus yang diam, agar baris
 * tidak lepas dari kursor di tepinya. Isinya harus memuat satu RowTitle.
 */
export function ClickableRow({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className="group/row grid min-w-0">
      <div
        className={cn(
          "relative isolate flex min-w-0 justify-between rounded-base border-2 border-border bg-background duration-300 group-hover/row:shadow-shadow motion-safe:transition-[translate,box-shadow] motion-safe:group-hover/row:-translate-x-1 motion-safe:group-hover/row:-translate-y-1",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Judul baris sebagai tombol yang area kliknya menutupi seluruh baris, termasuk garis tepi dan celah
 * yang muncul saat baris terangkat. Dengan begitu baris bisa dibuka
 * lewat keyboard, dan tombol aksi (z-10) tidak bersarang di dalam tombol lain.
 */
export function RowTitle({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-cursor-outline="container"
      onClick={onOpen}
      className="max-w-full text-left font-heading break-words outline-none after:absolute after:-inset-0.5 after:rounded-base motion-safe:group-hover/row:after:-right-1.5 motion-safe:group-hover/row:after:-bottom-1.5 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2"
    >
      {children}
    </button>
  );
}

interface DataRowProps {
  title: ReactNode;
  /** Keterangan di bawah judul, sebelum status. */
  meta: ReactNode;
  status: Status;
  /** Membuka info lengkap saat baris diklik. */
  onOpen: () => void;
  /** Tombol aksi. */
  children?: ReactNode;
}

/** Satu baris data dengan status dan tombol aksi (children) di sisi kanan. */
export function DataRow({ title, meta, status, onOpen, children }: DataRowProps) {
  return (
    <ClickableRow className="flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <RowTitle onOpen={onOpen}>{title}</RowTitle>
        <p className="mt-1 text-sm break-words">{meta}</p>
        <StatusBadge
          status={status}
          className="mt-2 duration-300 motion-safe:transition-transform motion-safe:group-hover/row:scale-105 motion-safe:group-hover/row:-rotate-3"
        />
      </div>
      {children && <div className="relative z-10 flex flex-wrap gap-3">{children}</div>}
    </ClickableRow>
  );
}

const ACTION_STYLES = {
  success: "bg-main",
  danger: "bg-danger",
  warning: "bg-warning",
  neutral: "bg-secondary-background",
};

interface ActionButtonProps {
  tone: keyof typeof ACTION_STYLES;
  /** Penjelasan akibat aksi, tampil sebagai tooltip. */
  hint: string;
  onClick: () => Promise<void>;
  children: ReactNode;
}

export function ActionButton({ tone, hint, onClick, children }: ActionButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    await onClick();
    setLoading(false);
  }

  return (
    <Hint label={hint}>
      <LoadingButton size="xs" loading={loading} onClick={handleClick} className={ACTION_STYLES[tone]}>
        {children}
      </LoadingButton>
    </Hint>
  );
}
