import { useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { LoadingButton } from "@/components/common/LoadingButton";
import { formatRupiah } from "@/lib/format";
import { runAction } from "@/lib/run-action";
import type { Donation } from "@/types";
import { cancelDonation } from "../api";

interface CancelDonationButtonProps {
  donation: Donation;
  size?: "default" | "xs";
  /** Memuat ulang data. Dipanggil juga saat gagal, karena donasinya mungkin ternyata sudah dibayar. */
  onSettled: () => void;
}

export function CancelDonationButton({ donation, size, onSettled }: CancelDonationButtonProps) {
  const [cancelling, setCancelling] = useState(false);

  async function handleClick() {
    const confirmed = await confirmAction({
      title: "Batalkan donasi ini?",
      description: `Tagihan ${formatRupiah(donation.amount)} akan ditutup dan tidak bisa dibayar lagi. Anda tetap bisa membuat donasi baru.`,
      confirmLabel: "Batalkan Donasi",
      destructive: true,
    });
    if (confirmed === null) return;

    setCancelling(true);
    await runAction(() => cancelDonation(donation.order_id), "Gagal membatalkan donasi.");
    setCancelling(false);
    onSettled();
  }

  return (
    <LoadingButton size={size} loading={cancelling} onClick={handleClick} className="bg-danger">
      Batalkan
    </LoadingButton>
  );
}
