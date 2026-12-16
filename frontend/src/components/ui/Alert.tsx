import type { ReactNode } from "react";

const TONES = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-rose-200 bg-rose-50 text-rose-700",
};

interface AlertProps {
  tone: keyof typeof TONES;
  dense?: boolean;
  children: ReactNode;
}

export function Alert({ tone, dense = false, children }: AlertProps) {
  return (
    <div
      className={`mt-4 rounded-xl border px-4 text-xs font-semibold ${dense ? "py-2.5" : "py-3"} ${TONES[tone]}`}
    >
      {children}
    </div>
  );
}
