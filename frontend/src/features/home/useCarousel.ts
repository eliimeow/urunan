import { useState } from "react";

type Direction = 1 | -1;

interface CarouselState {
  index: number;
  /** Slide yang sedang bergeser keluar. */
  leaving: number | null;
  direction: Direction;
  /** Bertambah setiap slide berganti; dipakai sebagai `key` agar animasi masuk diputar ulang. */
  turn: number;
}

/** Satu-satunya state carousel: autoplay, tombol, keyboard, dan geser semuanya lewat `go`. */
export function useCarousel(count: number) {
  const [state, setState] = useState<CarouselState>({ index: 0, leaving: null, direction: 1, turn: 0 });

  function go(direction: Direction) {
    if (count < 2) return;
    setState(({ index, turn }) => ({
      index: (index + direction + count) % count,
      leaving: index,
      direction,
      turn: turn + 1,
    }));
  }

  return {
    ...state,
    next: () => go(1),
    previous: () => go(-1),
    /** Dipanggil saat slide lama sudah keluar layar, supaya tidak bisa difokus lagi. */
    settle: () => setState((current) => ({ ...current, leaving: null })),
  };
}
