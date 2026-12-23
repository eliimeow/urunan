/** Sama dengan konstanta TYPE_* di UserNotification (backend). */
export type NotificationType =
  | "donation"
  | "campaign_approved"
  | "campaign_rejected"
  | "verification_approved"
  | "verification_rejected"
  | "disbursement_processed"
  | "disbursement_failed"
  | "campaign_update";

export interface UserNotification {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  /** Halaman di situs ini yang dibuka saat notifikasinya ditekan. */
  link: string;
  read_at: string | null;
  created_at: string;
}
