"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkle } from "@/components/common/Decor";
import { cn } from "@/lib/utils";

/** Sama dengan syarat kursor bertema di globals.css, ditambah pengguna yang tidak meminta gerakan dikurangi. */
const SUPPORTED_QUERY =
  "(hover: hover) and (pointer: fine) and (prefers-contrast: no-preference) and (forced-colors: none) and (prefers-reduced-motion: no-preference)";

const CONTROL_SELECTOR = "a[href], button, summary, label, input, [role='button']";

const CURSOR_SIZE = 20;
/** Jarak dari tepi elemen ke tengah garis sudut, cukup agar ring fokus di dalamnya tetap terlihat. */
const OUTLINE_GAP = 7;
const OUTLINE_MS = 280;
/** Selama di-hover, sudut melebar sejauh ini (px) lalu merapat lagi. */
const PULSE_DISTANCE = 3;
const PULSE_MS = 1400;
/** Panjang lengan sudut, dan batasnya terhadap sisi terpendek agar keempat sudut tidak pernah bersambung. */
const BRACKET_LENGTH = 22;
const BRACKET_MAX_RATIO = 0.32;

/** Waktu (ms) tiap jejak mengejar yang di depannya; makin kecil makin rapat. */
const TRAIL_LAG_MS = 38;
/** Batas jarak antar jejak, agar ekornya tetap pendek saat mouse digerakkan cepat. */
const TRAIL_MAX_GAP = 24;
const TRAIL = [
  { size: 14, shape: "rounded-full bg-warning" },
  { size: 22, shape: "sparkle" },
  { size: 12, shape: "rotate-45 bg-main" },
  { size: 15, shape: "rounded-full bg-info" },
  { size: 20, shape: "sparkle" },
  { size: 10, shape: "rounded-full bg-highlight" },
];

interface Point {
  x: number;
  y: number;
}

interface Box extends Point {
  width: number;
  height: number;
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

function mixBox(from: Box, to: Box, t: number): Box {
  return {
    x: mix(from.x, to.x, t),
    y: mix(from.y, to.y, t),
    width: mix(from.width, to.width, t),
    height: mix(from.height, to.height, t),
  };
}

/** Kotak seukuran kursor, tempat sudut hover berangkat dan kembali. */
const cursorBox = ({ x, y }: Point): Box => ({
  x: x - CURSOR_SIZE / 2,
  y: y - CURSOR_SIZE / 2,
  width: CURSOR_SIZE,
  height: CURSOR_SIZE,
});

/** Empat siku yang terpisah di pojok kotak. */
function bracketPath({ x, y, width, height }: Box): string {
  const arm = Math.min(BRACKET_LENGTH, Math.min(width, height) * BRACKET_MAX_RATIO);
  const right = x + width;
  const bottom = y + height;
  return [
    `M${x} ${y + arm}V${y}H${x + arm}`,
    `M${right - arm} ${y}H${right}V${y + arm}`,
    `M${right} ${bottom - arm}V${bottom}H${right - arm}`,
    `M${x + arm} ${bottom}H${x}V${bottom - arm}`,
  ].join("");
}

/**
 * Elemen yang diapit sudut. Bila yang terlihat sebagai tombol bukan elemen yang diklik, elemen itu
 * menandainya dengan `data-cursor-outline`: "content" untuk isinya, "container" untuk pembungkusnya.
 */
function outlinedElement(control: HTMLElement): Element {
  const { cursorOutline } = control.dataset;
  if (cursorOutline === "content") return control.firstElementChild ?? control;
  if (cursorOutline === "container") return control.offsetParent ?? control;
  return control;
}

/** Kursor bertema dengan jejak, dan siku di keempat pojok elemen yang bisa diklik. Cukup dipasang sekali di layout. */
export function CustomCursor() {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(SUPPORTED_QUERY);
    const update = () => setSupported(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return supported ? <CursorLayer /> : null;
}

function CursorLayer() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<SVGSVGElement>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Posisi ditulis langsung ke elemen, karena lewat state berarti render ulang di setiap frame
  useEffect(() => {
    const root = document.documentElement;
    const cursor = cursorRef.current;
    const outline = outlineRef.current;
    if (!cursor || !outline) return;
    const brackets = outline.querySelector("path");

    const pointer: Point = { x: 0, y: 0 };
    const trail: Point[] = TRAIL.map(() => ({ x: 0, y: 0 }));
    let trailStrength = 0;

    let hovered: Element | null = null;
    let outlined: Element | null = null;
    let box = cursorBox(pointer);
    let boxFrom = box;
    let boxStart = -Infinity;

    let active = false;
    let needsHitTest = false;
    let frame = 0;
    let lastTime = 0;

    function requestFrame() {
      if (frame) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(render);
    }

    function setOutlined(element: Element | null) {
      if (element === outlined) return;
      // Dari keadaan tersembunyi, sudut mulai dari kursor; antar elemen, sudut meluncur dari tempat terakhirnya
      const hidden = !outlined && performance.now() - boxStart >= OUTLINE_MS;
      boxFrom = hidden ? cursorBox(pointer) : box;
      boxStart = performance.now();
      outlined = element;
      outline!.toggleAttribute("data-visible", element !== null);
      if (!element) return;
      // Isi halaman bergulir di bawah navbar (z-40), jadi sudutnya juga; dialog dan menu berada di atasnya
      outline!.style.zIndex = element.closest("main, footer") ? "30" : "";
    }

    /** CSS yang menentukan: `none` berarti area biasa, `pointer` bisa diklik, selain itu (teks, ubah ukuran) kursor browser. */
    function hover(target: Element | null) {
      if (target === hovered) return;
      hovered = target;
      const style = target ? getComputedStyle(target).cursor : "";
      const control = style.endsWith("pointer") ? target?.closest<HTMLElement>(CONTROL_SELECTOR) : null;
      cursor!.toggleAttribute("data-visible", style === "none");
      setOutlined(control ? outlinedElement(control) : null);
      requestFrame();
    }

    function deactivate() {
      if (!active) return;
      active = false;
      hover(null);
      root.removeAttribute("data-custom-cursor");
    }

    function handlePointer(event: PointerEvent) {
      // Sentuhan dan pena di perangkat hibrida memakai kursor browser
      if (event.pointerType !== "mouse") return deactivate();
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!active) {
        active = true;
        root.setAttribute("data-custom-cursor", "");
        trail.forEach((point) => Object.assign(point, pointer));
      }
      hover(event.target instanceof Element ? event.target : null);
      requestFrame();
    }

    function handleScroll() {
      needsHitTest = active;
      if (active) requestFrame();
    }

    function renderOutline(now: number) {
      let goal = cursorBox(pointer);
      if (outlined) {
        const rect = outlined.getBoundingClientRect();
        const pulse = (1 - Math.cos(((now - boxStart) / PULSE_MS) * 2 * Math.PI)) / 2;
        const gap = OUTLINE_GAP + PULSE_DISTANCE * pulse;
        goal = {
          x: rect.x - gap,
          y: rect.y - gap,
          width: rect.width + gap * 2,
          height: rect.height + gap * 2,
        };
      }
      const progress = Math.max(0, Math.min(1, (now - boxStart) / OUTLINE_MS));
      box = mixBox(boxFrom, goal, 1 - (1 - progress) ** 3);
      brackets?.setAttribute("d", bracketPath(box));
      return progress < 1;
    }

    /** Jejak menyusul berurutan, dan mengecil sampai hilang saat mendekati kursor yang diam. */
    function renderTrail(elapsed: number) {
      const follow = 1 - Math.exp(-elapsed / TRAIL_LAG_MS);
      const strengthGoal = cursor!.hasAttribute("data-visible") ? 1 : 0;
      trailStrength = mix(trailStrength, strengthGoal, follow);

      let moving = false;
      let ahead = pointer;
      trail.forEach((point, i) => {
        point.x = mix(point.x, ahead.x, follow);
        point.y = mix(point.y, ahead.y, follow);
        const gap = Math.hypot(point.x - ahead.x, point.y - ahead.y);
        if (gap > TRAIL_MAX_GAP) {
          point.x = mix(ahead.x, point.x, TRAIL_MAX_GAP / gap);
          point.y = mix(ahead.y, point.y, TRAIL_MAX_GAP / gap);
        }
        ahead = point;

        const distance = Math.hypot(point.x - pointer.x, point.y - pointer.y);
        if (distance > 0.5) moving = true;
        const strength = trailStrength * Math.min(1, distance / 24) * (1 - (i / TRAIL.length) * 0.5);
        const element = trailRefs.current[i];
        if (!element) return;
        element.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) scale(${strength})`;
        // Memudar lebih lambat daripada mengecil, agar warnanya tetap terbaca
        element.style.opacity = String(Math.min(1, strength * 1.6));
      });
      return moving;
    }

    function render(now: number) {
      frame = 0;
      // Elemen di bawah kursor bisa berganti tanpa mouse bergerak: digulir, dialog ditutup, atau pindah halaman
      if (active && (needsHitTest || (hovered && !hovered.isConnected))) {
        hover(document.elementFromPoint(pointer.x, pointer.y));
      }
      needsHitTest = false;

      cursor!.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
      const outlineMoving = renderOutline(now);
      // Waktu frame bisa sedikit lebih awal dari performance.now() saat frame diminta
      const trailMoving = renderTrail(Math.max(0, now - lastTime));
      lastTime = now;

      // Selama ada elemen yang diapit, ukurannya terus diikuti; selain itu berhenti saat semuanya diam
      if (!frame && (outlined || outlineMoving || trailMoving)) frame = requestAnimationFrame(render);
    }

    const options = { passive: true, capture: true };
    document.addEventListener("pointermove", handlePointer, options);
    document.addEventListener("pointerover", handlePointer, options);
    document.addEventListener("pointercancel", deactivate, options);
    document.addEventListener("scroll", handleScroll, options);
    root.addEventListener("pointerleave", deactivate);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", handlePointer, options);
      document.removeEventListener("pointerover", handlePointer, options);
      document.removeEventListener("pointercancel", deactivate, options);
      document.removeEventListener("scroll", handleScroll, options);
      root.removeEventListener("pointerleave", deactivate);
      root.removeAttribute("data-custom-cursor");
    };
  }, []);

  return (
    // Garis kursor hitam di mode terang dan putih di mode gelap, berbeda dari border lain yang selalu hitam
    <div aria-hidden="true" className="[--border:var(--surface-foreground)] print:hidden">
      <svg
        ref={outlineRef}
        className="pointer-events-none fixed inset-0 z-110 size-full fill-none opacity-0 transition-opacity duration-200 data-visible:opacity-100"
      >
        <path className="stroke-border" strokeWidth={4} />
      </svg>

      {TRAIL.map(({ size, shape }, i) => (
        <div
          key={i}
          ref={(element) => {
            trailRefs.current[i] = element;
          }}
          className="pointer-events-none fixed top-0 left-0 z-110 opacity-0 will-change-transform"
        >
          <div className="-translate-1/2" style={{ width: size, height: size }}>
            {shape === "sparkle" ? (
              <Sparkle strokeWidth={2} className="size-full text-accent" />
            ) : (
              <div className={cn("size-full border-2 border-border", shape)} />
            )}
          </div>
        </div>
      ))}

      <div ref={cursorRef} className="group/cursor pointer-events-none fixed top-0 left-0 z-110 will-change-transform">
        <div
          className="flex -translate-1/2 scale-0 items-center justify-center rounded-full border-3 border-border bg-highlight opacity-0 transition-[scale,opacity] duration-200 group-data-visible/cursor:scale-100 group-data-visible/cursor:opacity-100"
          style={{ width: CURSOR_SIZE, height: CURSOR_SIZE }}
        >
          <span className="size-1 rounded-full bg-border" />
        </div>
      </div>
    </div>
  );
}
