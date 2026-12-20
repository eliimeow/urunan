import { useEffect, useState } from "react";
import { ProgressBar } from "@/components/common/ProgressBar";
import { formatDateTime } from "@/lib/format";

const UNITS = [
  { label: "jam", seconds: 3600, wrap: Infinity },
  { label: "menit", seconds: 60, wrap: 60 },
  { label: "detik", seconds: 1, wrap: 60 },
];

/** Hitung mundur batas waktu pembayaran beserta bar yang menyusut. */
export function PaymentDeadline({ createdAt, expiredAt }: { createdAt: string; expiredAt: string }) {
  const start = new Date(createdAt).getTime();
  const end = new Date(expiredAt).getTime();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const secondsLeft = Math.max(0, Math.floor((end - now) / 1000));
  const percentLeft = Math.min(100, Math.max(0, Math.ceil(((end - now) / (end - start)) * 100)));

  return (
    <div className="border-b-2 border-border bg-highlight p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-heading">{secondsLeft > 0 ? "Sisa waktu pembayaran" : "Waktu pembayaran habis"}</p>
          <p className="mt-1 text-sm">Bayar sebelum {formatDateTime(expiredAt)}</p>
        </div>
        <div role="timer" aria-label="Sisa waktu pembayaran" className="flex gap-2">
          {UNITS.map(({ label, seconds, wrap }) => (
            <span
              key={label}
              className="flex w-14 flex-col items-center rounded-base border-2 border-border bg-secondary-background py-1 shadow-shadow"
            >
              <span className="text-xl font-heading tabular-nums">
                {String(Math.floor(secondsLeft / seconds) % wrap).padStart(2, "0")}
              </span>
              <span className="text-xs">{label}</span>
            </span>
          ))}
        </div>
      </div>
      <ProgressBar
        percent={percentLeft}
        label="Sisa waktu"
        hint={`${percentLeft}% waktu tersisa`}
        className="mt-5 **:data-[slot=progress-indicator]:bg-warning"
      />
    </div>
  );
}
