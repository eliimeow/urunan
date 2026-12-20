import type { ReactionType } from "./campaign";
import type { Donation } from "./donation";

export type ActivityType = "donation" | ReactionType | "campaign" | "update";

/** Satu aktivitas pengguna pada sebuah kampanye. */
export interface Activity {
  /** ID di tabel asalnya; hanya unik bersama `type`. */
  id: number;
  type: ActivityType;
  occurred_at: string;
  campaign: {
    id: number;
    title: string;
    /** Null bila halaman kampanyenya tidak bisa dibuka lagi. */
    slug: string | null;
    category: string | null;
  };
  /** Hanya untuk donasi. */
  donation: Pick<Donation, "order_id" | "amount" | "status"> | null;
  /** Judul kabar; hanya untuk kabar terbaru. */
  update_title: string | null;
}
