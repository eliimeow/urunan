import { useEffect, useRef, type ComponentPropsWithoutRef, type CSSProperties } from "react";

/** Arah datangnya elemen: dari bawah, atas, kiri, kanan, atau membesar di tempat. */
export type RevealFrom = "below" | "above" | "left" | "right" | "scale";

const STAGGER_MS = 70;
/** Elemen setelah ini muncul bersamaan, agar yang terakhir tidak lama ditunggu. */
const MAX_STEPS = 8;

let observer: IntersectionObserver | null = null;

/**
 * Satu observer untuk semua elemen. Yang terlihat bersamaan muncul berurutan sesuai letaknya di
 * halaman, jadi jedanya menyesuaikan sendiri: satu baris di desktop, satu per satu di ponsel.
 */
function getObserver(): IntersectionObserver {
  observer ??= new IntersectionObserver(
    (entries, self) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => entry.target as HTMLElement)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach((element, i) => {
          element.style.setProperty("--reveal-delay", `${Math.min(i, MAX_STEPS) * STAGGER_MS}ms`);
          element.dataset.revealed = "";
          self.unobserve(element);
        });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  return observer;
}

interface RevealProps extends ComponentPropsWithoutRef<"div"> {
  as?: "div" | "li" | "span" | "section" | "h1" | "h2" | "p";
  from?: RevealFrom;
  /** Untuk bagian paling atas: langsung muncul pada urutan ini tanpa menunggu JavaScript atau gulir. */
  step?: number;
}

/** Elemen yang muncul dengan animasi saat masuk layar. Gayanya di globals.css (`data-reveal`). */
export function Reveal({ as = "div", from = "below", step, style, ...props }: RevealProps) {
  const Tag = as as "div";
  const ref = useRef<HTMLDivElement>(null);
  const immediate = step !== undefined;

  useEffect(() => {
    const element = ref.current;
    if (!element || immediate) return;
    getObserver().observe(element);
    return () => observer?.unobserve(element);
  }, [immediate]);

  return (
    <Tag
      ref={ref}
      data-reveal={from}
      data-revealed={immediate ? "" : undefined}
      style={immediate ? ({ "--reveal-delay": `${step * STAGGER_MS}ms`, ...style } as CSSProperties) : style}
      {...props}
    />
  );
}
