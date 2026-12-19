import { useAuth } from "@/features/auth/AuthProvider";
import type { Donation } from "@/types";

/** Bagaimana nama donatur tampil di publik, dengan pengaturan akunnya ikut dihitung. */
export function DonorVisibility({ donation }: { donation: Donation }) {
  const { user } = useAuth();
  // Admin juga bisa membuka donasi orang lain, jadi pengaturannya sendiri tidak boleh dipakai
  const hiddenBySetting = user?.id === donation.user_id && user.hide_name;

  return <>{donation.is_anonymous || hiddenBySetting ? "Anonim (Hamba Allah)" : "Tampil publik"}</>;
}
