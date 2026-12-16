export interface Disbursement {
  id: number;
  campaign_id: number;
  amount: number;
  platform_fee: number;
  bank_name: string;
  account_number_masked?: string;
  account_holder: string;
  status: "pending" | "processed" | "failed";
  proof_path: string | null;
  note: string | null;
  processed_at: string | null;
  created_at: string;
  campaign?: {
    id: number;
    title: string;
    slug: string;
    collected_amount: number;
    user?: { id: number; name: string; email: string };
  };
}
