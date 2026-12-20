import { Alert } from "@/components/common/Alert";
import { DonationFormSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { useLoad } from "@/hooks/useLoad";
import type { Campaign, User } from "@/types";
import { getPendingDonation } from "../api";
import { DonationForm } from "./DonationForm";
import { PendingDonationNotice } from "./PendingDonationNotice";

/** Form donasi, atau donasi sebelumnya bila masih menunggu pembayaran. */
export function DonationGate({ campaign, user }: { campaign: Campaign; user: User }) {
  const { data: pending, loading, error, reload } = useLoad(getPendingDonation);

  if (loading) return <DonationFormSkeleton />;
  if (error) {
    return (
      <Alert tone="error" title="Gagal memeriksa donasi Anda" className="mt-0">
        {error}
        <Button variant="neutral" size="xs" onClick={reload} className="mt-2">
          Coba lagi
        </Button>
      </Alert>
    );
  }
  if (pending) return <PendingDonationNotice donation={pending} onSettled={reload} />;

  return <DonationForm campaign={campaign} user={user} onBlocked={reload} />;
}
