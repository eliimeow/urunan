/** Emas, perak, dan perunggu untuk peringkat 1 sampai 3. */
export const RANK_COLORS: Record<number, string> = { 1: "bg-warning", 2: "bg-silver", 3: "bg-bronze" };

/** Latar muda dan bar sewarna untuk isi kartu peringkat 1 sampai 3. */
export const RANK_CARD_COLORS: Record<number, string> = {
  1: "bg-warning/25 **:data-[slot=progress-indicator]:bg-warning",
  2: "bg-silver/25 **:data-[slot=progress-indicator]:bg-silver",
  3: "bg-bronze/25 **:data-[slot=progress-indicator]:bg-bronze",
};
