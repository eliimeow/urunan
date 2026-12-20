import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const TONES = ["bg-main", "bg-warning", "bg-danger", "bg-info", "bg-highlight", "bg-accent"];
const SHAPES = ["size-4", "h-5 w-2", "size-3.5 rounded-full"];

/** Sebaran merata 0 sampai 1 yang terlihat acak, tetapi selalu sama di tiap render. */
const spread = (i: number, step: number) => (i * step) % 1;

const PIECES = Array.from({ length: 72 }, (_, i) => {
  const fromLeft = i % 2 === 0;
  const reach = (fromLeft ? 1 : -1) * (8 + spread(i, 0.618) * 62);
  const rise = 45 + spread(i, 0.383) * 50;
  const turn = (fromLeft ? 1 : -1) * (300 + spread(i, 0.271) * 500);
  return {
    className: cn(fromLeft ? "left-0" : "right-0", TONES[i % TONES.length], SHAPES[i % SHAPES.length]),
    style: {
      "--confetti-peak": `translate(${reach.toFixed(1)}vw, -${rise.toFixed(1)}vh) rotate(${Math.round(turn)}deg)`,
      "--confetti-end": `translate(${(reach * 1.2).toFixed(1)}vw, 10vh) rotate(${Math.round(turn * 2.5)}deg)`,
      animationDelay: `${Math.round(spread(i, 0.754) * 700)}ms`,
    } as CSSProperties,
  };
});

/**
 * Konfeti sekali jalan yang ditembakkan dari kedua sudut bawah layar saat komponen ini dipasang.
 * Lewat portal, supaya memenuhi layar dan tampil di atas dialog meskipun induknya memakai `transform`.
 */
export function Confetti() {
  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-100 overflow-clip">
      {PIECES.map(({ className, style }, i) => (
        <span key={i} style={style} className={cn("absolute bottom-0 border-2 border-border opacity-0 confetti-shot", className)} />
      ))}
    </div>,
    document.body
  );
}
