import type { ReactNode, SVGProps } from "react";
import { cn } from "@/lib/utils";

/*
 * Bentuk hiasan bergaya neo-brutalism. Warnanya mengikuti kelas `text-*`, garis tepinya selalu hitam
 * setebal 3px berapa pun ukurannya. Semuanya murni hiasan: tidak dibacakan dan tidak bisa diklik.
 * Gerakannya (`decor-float`, `decor-spin`, `decor-twinkle`, `decor-parallax`) ada di globals.css.
 */
type ShapeProps = SVGProps<SVGSVGElement>;

function Shape({ className, children, ...props }: ShapeProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      fill="currentColor"
      stroke="var(--border)"
      strokeWidth={3}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={cn("theme-light pointer-events-none overflow-visible", className)}
      {...props}
    >
      {children}
    </svg>
  );
}

function starPoints(spikes: number, inner: number): string {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const radius = i % 2 === 0 ? 48 : inner;
    const angle = (Math.PI * i) / spikes;
    return `${(50 + radius * Math.sin(angle)).toFixed(1)},${(50 - radius * Math.cos(angle)).toFixed(1)}`;
  }).join(" ");
}

const BURST_POINTS = starPoints(16, 37);

export function Starburst(props: ShapeProps) {
  return (
    <Shape {...props}>
      <polygon points={BURST_POINTS} vectorEffect="non-scaling-stroke" />
    </Shape>
  );
}

export function Sparkle(props: ShapeProps) {
  return (
    <Shape {...props}>
      <path
        d="M50 2C54 34 66 46 98 50C66 54 54 66 50 98C46 66 34 54 2 50C34 46 46 34 50 2Z"
        vectorEffect="non-scaling-stroke"
      />
    </Shape>
  );
}

export function Blob(props: ShapeProps) {
  return (
    <Shape {...props}>
      <path
        d="M58 4C79 5 95 19 96 39C97 55 86 60 87 74C88 90 71 99 54 95C42 92 36 84 23 82C7 79 0 64 5 49C9 37 20 36 25 25C31 11 42 3 58 4Z"
        vectorEffect="non-scaling-stroke"
      />
    </Shape>
  );
}

/** Coretan bergelombang; melebar mengikuti kotaknya tanpa mengubah tebal garis. */
export function Squiggle(props: ShapeProps) {
  const path = "M4 12C14 2 22 2 31 11S49 20 58 11S76 2 85 11S103 20 112 11S130 2 139 11S150 18 156 10";
  return (
    <Shape viewBox="0 0 160 22" preserveAspectRatio="none" {...props}>
      <path d={path} fill="none" strokeWidth={11} vectorEffect="non-scaling-stroke" />
      <path d={path} fill="none" stroke="currentColor" strokeWidth={5} vectorEffect="non-scaling-stroke" />
    </Shape>
  );
}

const PETALS = 8;
const FLOWER_PATH = Array.from({ length: PETALS + 1 }, (_, i) => {
  const angle = (2 * Math.PI * i) / PETALS;
  const point = `${(50 + 35 * Math.sin(angle)).toFixed(1)} ${(50 - 35 * Math.cos(angle)).toFixed(1)}`;
  return i === 0 ? `M${point}` : `A14 14 0 0 1 ${point}`;
}).join("");

export function Flower(props: ShapeProps) {
  return (
    <Shape {...props}>
      <path d={`${FLOWER_PATH}Z`} vectorEffect="non-scaling-stroke" />
      <circle cx="50" cy="50" r="13" fill="var(--secondary-background)" vectorEffect="non-scaling-stroke" />
    </Shape>
  );
}

export function Bolt(props: ShapeProps) {
  return (
    <Shape {...props}>
      <path d="M60 2L16 56H45L34 98L84 40H54L74 2Z" vectorEffect="non-scaling-stroke" />
    </Shape>
  );
}

const SPIRAL_POINTS = Array.from({ length: 61 }, (_, i) => {
  const angle = (i / 60) * 1.75 * 2 * Math.PI;
  const radius = 4 + (i / 60) * 42;
  return `${(50 + radius * Math.cos(angle)).toFixed(1)},${(50 + radius * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

export function Spiral(props: ShapeProps) {
  return (
    <Shape {...props}>
      <polyline points={SPIRAL_POINTS} fill="none" strokeWidth={11} vectorEffect="non-scaling-stroke" />
      <polyline points={SPIRAL_POINTS} fill="none" stroke="currentColor" strokeWidth={5} vectorEffect="non-scaling-stroke" />
    </Shape>
  );
}

/** Tanda bintang seperti huruf password yang disamarkan. */
export function Asterisk(props: ShapeProps) {
  const arms = "M50 14V86M19 32L81 68M19 68L81 32";
  return (
    <Shape {...props}>
      <path d={arms} strokeWidth={26} />
      <path d={arms} stroke="currentColor" strokeWidth={19} />
    </Shape>
  );
}

/** Busur berlapis untuk pojok kanan bawah; pembungkusnya harus memotong bagian yang keluar. */
export function CornerArcs(props: ShapeProps) {
  return (
    <Shape {...props}>
      <circle cx="100" cy="100" r="96" fill="var(--accent)" vectorEffect="non-scaling-stroke" />
      <circle cx="100" cy="100" r="68" fill="var(--highlight)" vectorEffect="non-scaling-stroke" />
      <circle cx="100" cy="100" r="40" fill="var(--warning)" vectorEffect="non-scaling-stroke" />
    </Shape>
  );
}

/** Ekor balon percakapan beserta bayangannya; menempel di tepi bawah kotak `border-2 shadow-shadow` sewarna. */
export function BubbleTail({ className }: { className?: string }) {
  const tail = "M2 0V20L26 0";
  return (
    <Shape viewBox="0 0 32 24" strokeWidth={2} className={cn("absolute top-full h-6 w-8", className)}>
      <path d={tail} transform="translate(4 4)" fill="var(--border)" />
      <path d={tail} />
    </Shape>
  );
}

/** Kisi titik; satu elemen dengan latar berulang, bukan satu elemen per titik. */
export function Dots({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("pointer-events-none block bg-dots", className)} />;
}

/** Kata dalam judul yang digarisbawahi dengan coretan. */
export function Underlined({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <Squiggle className={cn("absolute top-full left-0 h-3 w-full", className)} />
    </span>
  );
}
