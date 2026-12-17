import { useState, type ReactNode } from "react";
import { Hint } from "@/components/common/Hint";
import { LoadingButton } from "@/components/common/LoadingButton";
import { StatusBadge, type Status } from "@/components/common/StatusBadge";

interface AdminRowProps {
  title: ReactNode;
  /** Keterangan di bawah judul, sebelum status. */
  meta: ReactNode;
  status: Status;
  children: ReactNode;
}

/** Satu baris data dengan status dan tombol aksi (children) di sisi kanan. */
export function AdminRow({ title, meta, status, children }: AdminRowProps) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-base border-2 border-border bg-background p-4 sm:flex-row sm:items-center">
      <div>
        <p className="font-heading">{title}</p>
        <p className="mt-1 text-sm">{meta}</p>
        <StatusBadge status={status} className="mt-2" />
      </div>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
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
