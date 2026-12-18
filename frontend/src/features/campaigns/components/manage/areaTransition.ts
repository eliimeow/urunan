import type { ComponentProps } from "react";
import type { AnimationMatchBy, Area } from "recharts";

type InterpolateArea = NonNullable<ComponentProps<typeof Area>["animationInterpolateFn"]>;
type Point = ReturnType<InterpolateArea>[number];

/** Titik bantu selama animasi, agar lengkungan lama dan baru sama-sama terwakili. */
const SAMPLES = 48;

/** Dipasangkan menurut posisi; titik tanpa pasangan tetap diteruskan ke morphArea sebagai "removed"/"added". */
export const matchByPosition: AnimationMatchBy<{ x: number | null }> = (point) => point.x;

/**
 * Mengubah kurva lama menjadi kurva baru walau jumlah titiknya berbeda. Bawaan recharts memasangkan titik
 * menurut urutan, sehingga bentuknya melompat saat titiknya berkurang.
 */
export const morphArea: InterpolateArea = (items, progress) => {
  const next = (items ?? []).flatMap((item) => (item.status === "removed" ? [] : [item.next]));
  const prev = (items ?? []).flatMap((item) => (item.status === "added" ? [] : [item.prev]));
  if (progress === 1 || prev.length === 0 || next.length === 0) return next;

  const from = monotoneCurve(prev);
  const to = monotoneCurve(next);
  const start = next[0].x ?? 0;
  const width = (next[next.length - 1].x ?? 0) - start;
  const grid = Array.from({ length: SAMPLES + 1 }, (_, i) => start + (width * i) / SAMPLES);
  const positions = [...prev, ...next].flatMap((point) => (point.x === null ? [] : [point.x]));

  return Array.from(new Set([...grid, ...positions]))
    .sort((a, b) => a - b)
    .map((x) => ({ ...next[0], x, y: from(x) + (to(x) - from(x)) * progress }));
};

/** Nilai y pada kurva yang sama dengan `type="monotone"` (d3 curveMonotoneX). */
function monotoneCurve(points: readonly Point[]): (x: number) => number {
  const knots = points
    .flatMap(({ x, y }) => (x === null || y === null ? [] : [{ x, y }]))
    .sort((a, b) => a.x - b.x);
  const last = knots.length - 1;
  if (last < 1) return () => knots[0]?.y ?? 0;

  const slopes = knots.slice(1).map((knot, i) => (knot.y - knots[i].y) / (knot.x - knots[i].x));
  const tangents = knots.map((knot, i) => {
    if (i === 0 || i === last) return 0;
    const [before, after] = [slopes[i - 1], slopes[i]];
    const [left, right] = [knot.x - knots[i - 1].x, knots[i + 1].x - knot.x];
    const average = (before * right + after * left) / (left + right);
    return (Math.sign(before) + Math.sign(after)) * Math.min(Math.abs(before), Math.abs(after), Math.abs(average) / 2);
  });
  tangents[0] = last === 1 ? slopes[0] : (3 * slopes[0] - tangents[1]) / 2;
  tangents[last] = last === 1 ? slopes[0] : (3 * slopes[last - 1] - tangents[last - 1]) / 2;

  return (x) => {
    if (x <= knots[0].x) return knots[0].y;
    if (x >= knots[last].x) return knots[last].y;
    const i = knots.findIndex((knot) => knot.x > x) - 1;
    const width = knots[i + 1].x - knots[i].x;
    const t = (x - knots[i].x) / width;
    return (
      knots[i].y * (1 + 2 * t) * (1 - t) ** 2 +
      knots[i + 1].y * t ** 2 * (3 - 2 * t) +
      width * t * (1 - t) * (tangents[i] * (1 - t) - tangents[i + 1] * t)
    );
  };
}
