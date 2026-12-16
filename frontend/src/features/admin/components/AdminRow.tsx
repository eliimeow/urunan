import type { ReactNode } from "react";

interface AdminRowProps {
  title: ReactNode;
  /** Keterangan di bawah judul, sebelum status. */
  meta: ReactNode;
  status: string;
  children: ReactNode;
}

/** Satu baris data dengan status dan tombol aksi (children) di sisi kanan. */
export function AdminRow({ title, meta, status, children }: AdminRowProps) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="text-xs text-slate-600">
          {meta} &bull; Status: <span className="font-bold uppercase">{status}</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const ACTION_STYLES = {
  success: "bg-emerald-600 text-white",
  danger: "bg-rose-600 text-white",
  muted: "bg-slate-600 text-white",
  warning: "border border-amber-400 text-amber-700",
  outline: "border border-slate-300 text-slate-700",
  plain: "border border-slate-300",
};

interface ActionButtonProps {
  tone: keyof typeof ACTION_STYLES;
  onClick: () => void;
  children: ReactNode;
}

export function ActionButton({ tone, onClick, children }: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${ACTION_STYLES[tone]}`}
    >
      {children}
    </button>
  );
}
