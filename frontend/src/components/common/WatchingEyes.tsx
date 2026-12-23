"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Jarak terjauh pupil dari tengah mata, dalam satuan SVG, supaya tidak keluar dari bola matanya. */
const PUPIL_REACH = 7;
/** Pada jarak kursor ini (px) mata sudah melirik penuh; lebih dekat dari itu lirikannya mengecil. */
const FULL_GLANCE_PX = 160;

interface WatchingEyesProps {
  /** Titik tengah tiap mata di dalam SVG pembungkusnya. */
  eyes: [cx: number, cy: number][];
  closed: boolean;
}

/** Sepasang mata di dalam SVG yang melirik ke kursor atau sentuhan, dan terpejam saat `closed`. */
export function WatchingEyes({ eyes, closed }: WatchingEyesProps) {
  const ref = useRef<SVGGElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    function look({ clientX, clientY }: PointerEvent) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        ref.current?.querySelectorAll<SVGGElement>("[data-eye]").forEach((eye) => {
          const { left, top, width, height } = eye.getBoundingClientRect();
          const dx = clientX - left - width / 2;
          const dy = clientY - top - height / 2;
          const distance = Math.hypot(dx, dy);
          const reach = PUPIL_REACH * Math.min(1, distance / FULL_GLANCE_PX);
          const pupil = eye.querySelector<SVGGElement>("[data-pupil]");
          if (pupil && distance > 0) {
            pupil.style.transform = `translate(${(dx / distance) * reach}px, ${(dy / distance) * reach}px)`;
          }
        });
      });
    }

    const options = { passive: true };
    document.addEventListener("pointermove", look, options);
    document.addEventListener("pointerdown", look, options);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", look);
      document.removeEventListener("pointerdown", look);
    };
  }, []);

  return (
    <g ref={ref}>
      {eyes.map(([cx, cy]) => (
        <g key={cx}>
          <path
            d={`M${cx - 14} ${cy + 3}C${cx - 8} ${cy + 12} ${cx + 8} ${cy + 12} ${cx + 14} ${cy + 3}`}
            strokeWidth={6}
            className={cn("transition-opacity duration-150 motion-reduce:transition-none", !closed && "opacity-0")}
          />
          <g
            data-eye
            className={cn(
              "origin-center transition-[scale,opacity] duration-200 [transform-box:fill-box] motion-reduce:transition-none",
              closed && "scale-y-10 opacity-0"
            )}
          >
            <circle cx={cx} cy={cy} r="17" fill="var(--secondary-background)" />
            <g data-pupil stroke="none" className="transition-transform duration-150 ease-out">
              <circle cx={cx} cy={cy} r="8.5" fill="var(--foreground)" />
              <circle cx={cx + 3} cy={cy - 3} r="2.8" fill="var(--secondary-background)" />
            </g>
          </g>
        </g>
      ))}
    </g>
  );
}
