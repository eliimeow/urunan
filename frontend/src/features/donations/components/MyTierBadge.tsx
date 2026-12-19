import { TierBadge } from "@/components/common/TierBadge";
import { useLoad } from "@/hooks/useLoad";
import { getMyTier } from "../api";

/** Tier milik sendiri di kepala dashboard. Bila gagal dimuat tidak tampil; halaman Profil yang menjelaskannya. */
export function MyTierBadge() {
  const { data } = useLoad(getMyTier);
  return data && <TierBadge tier={data.tier} />;
}
