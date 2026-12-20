import { Check, HandHeart, Undo2, Wallet, X, type LucideIcon } from "lucide-react";
import { ProgressBar } from "@/components/common/ProgressBar";
import { cn } from "@/lib/utils";
import type { Donation } from "@/types";

interface ProgressStep {
  label: string;
  /** Keterangan di bawah nama langkah, supaya keadaannya tidak hanya terbaca dari warna. */
  note: string;
  icon: LucideIcon;
  tone: string;
}

const CREATED: ProgressStep = { label: "Donasi dibuat", note: "Selesai", icon: HandHeart, tone: "bg-main" };
const PAID: ProgressStep = { label: "Pembayaran", note: "Selesai", icon: Wallet, tone: "bg-main" };
const UNREACHED: ProgressStep = { label: "Donasi diterima", note: "Belum", icon: Check, tone: "bg-secondary-background" };

const stopped = (note: string): ProgressStep => ({ label: "Pembayaran", note, icon: X, tone: "bg-danger" });

const PROGRESS: Record<Donation["status"], { percent: number; current: number; steps: ProgressStep[] }> = {
  pending: {
    percent: 50,
    current: 1,
    steps: [CREATED, { label: "Pembayaran", note: "Menunggu", icon: Wallet, tone: "bg-warning" }, UNREACHED],
  },
  paid: { percent: 100, current: 2, steps: [CREATED, PAID, { ...UNREACHED, note: "Selesai", tone: "bg-main" }] },
  failed: { percent: 50, current: 1, steps: [CREATED, stopped("Gagal"), UNREACHED] },
  expired: { percent: 50, current: 1, steps: [CREATED, stopped("Kedaluwarsa"), UNREACHED] },
  cancelled: { percent: 50, current: 1, steps: [CREATED, stopped("Dibatalkan"), UNREACHED] },
  refunded: {
    percent: 100,
    current: 2,
    steps: [CREATED, PAID, { label: "Dana dikembalikan", note: "Selesai", icon: Undo2, tone: "bg-info" }],
  },
};

/** Perjalanan donasi dalam tiga langkah; barnya bergerak sendiri begitu statusnya berubah. */
export function PaymentProgress({ status }: { status: Donation["status"] }) {
  const { percent, current, steps } = PROGRESS[status];

  return (
    <div className="relative isolate">
      {/* Ujung bar tepat di tengah langkah pertama dan terakhir, yaitu seperenam lebar dari tepi */}
      <ProgressBar
        percent={percent}
        label="Progres donasi"
        hint={`Langkah ${current + 1} dari ${steps.length}: ${steps[current].label}`}
        className="absolute inset-x-1/6 top-4 -z-10"
      />
      <ol className="grid grid-cols-3">
        {steps.map(({ label, note, icon: Icon, tone }, i) => (
          <li key={i} aria-current={i === current ? "step" : undefined} className="flex flex-col items-center px-1 text-center">
            <span
              className={cn(
                "flex size-12 items-center justify-center rounded-base border-2 border-border",
                i === current && "-rotate-6 shadow-shadow",
                tone
              )}
            >
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <span className="mt-3 text-sm leading-tight font-heading sm:text-base">{label}</span>
            <span className="mt-1 text-xs sm:text-sm">{note}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
