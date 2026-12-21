export type TierKey = "amatir" | "junior" | "senior" | "ahli" | "ternama" | "terhormat" | "sultan" | "filantropi";

/** Nama dan nominalnya dari backend/config/tiers.php. */
export interface Tier {
  key: TierKey;
  /** 1 untuk yang terendah. */
  level: number;
  name: string;
  /** Total donasi lunas minimum. */
  min_amount: number;
}

export interface TierStep extends Tier {
  /** Kapan tier ini dicapai; null bila belum. */
  reached_at: string | null;
}

export interface MyTier {
  tier: Tier;
  /** Null bila sudah di tier tertinggi. */
  next: Tier | null;
  total_donated: number;
  /** Total donasi dibanding nominal tier berikutnya. */
  percent: number;
  tiers: TierStep[];
}

export interface TierChange {
  from: Tier;
  to: Tier;
}
