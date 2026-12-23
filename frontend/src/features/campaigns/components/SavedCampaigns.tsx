import Link from "next/link";
import { PanelCard } from "@/components/common/PanelCard";
import { usePagedList } from "@/hooks/usePagedList";
import { getSavedCampaigns } from "../api";
import { CampaignGrid } from "./CampaignGrid";

/** Kampanye yang disimpan pengguna, yang terakhir disimpan dulu. */
export function SavedCampaigns() {
  const list = usePagedList(getSavedCampaigns);

  return (
    <PanelCard title="Kampanye Tersimpan" className="mt-6">
      <CampaignGrid
        list={list}
        emptyText={
          <>
            Belum ada kampanye tersimpan. Tekan Simpan di halaman kampanye untuk membukanya lagi dari sini.{" "}
            <Link href="/#kampanye" className="text-link">
              Jelajahi kampanye
            </Link>
          </>
        }
      />
    </PanelCard>
  );
}
