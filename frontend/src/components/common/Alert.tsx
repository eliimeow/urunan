import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import { useState, type AnimationEvent, type ReactNode } from "react";
import { Alert as BaseAlert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

export const ALERT_TONES = {
  success: { className: "bg-main", icon: CircleCheck },
  info: { className: "bg-info", icon: Info },
  warning: { className: "bg-warning", icon: TriangleAlert },
  error: { className: "bg-danger", icon: TriangleAlert },
};

const SLIDE_DOWN = "animate-[alert-slide-down_0.5s_cubic-bezier(0.4,0,0.2,1)_both]";
const SLIDE_UP = "animate-[alert-slide-up_0.5s_cubic-bezier(0.4,0,0.2,1)_forwards]";
const COUNTDOWN =
  "after:absolute after:bottom-0 after:left-0 after:h-1 after:w-full after:origin-left after:bg-current after:opacity-40 after:animate-[alert-progress_5s_linear_forwards]";

interface AlertProps {
  tone: keyof typeof ALERT_TONES;
  title?: string;
  className?: string;
  /** Bila diisi, alert hilang sendiri setelah 5 detik lalu memanggil fungsi ini. */
  onDismiss?: () => void;
  children: ReactNode;
}

export function Alert({ tone, title, className, onDismiss, children }: AlertProps) {
  const [closing, setClosing] = useState(false);
  const { className: toneClass, icon: Icon } = ALERT_TONES[tone];

  // Urutannya: turun, hitung mundur, naik. Tiap tahap dimulai saat animasi sebelumnya selesai.
  function handleAnimationEnd(e: AnimationEvent) {
    if (e.animationName === "alert-progress") setClosing(true);
    if (e.animationName === "alert-slide-up") onDismiss?.();
  }

  return (
    <BaseAlert
      onAnimationEnd={handleAnimationEnd}
      className={cn(
        "mt-4 overflow-hidden motion-reduce:animate-none motion-reduce:after:hidden",
        closing ? SLIDE_UP : SLIDE_DOWN,
        onDismiss && !closing && COUNTDOWN,
        toneClass,
        className
      )}
    >
      <Icon />
      {title && <AlertTitle>{title}</AlertTitle>}
      <AlertDescription>{children}</AlertDescription>
    </BaseAlert>
  );
}
