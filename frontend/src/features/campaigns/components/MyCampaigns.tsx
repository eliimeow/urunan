import { Megaphone, Plus, X } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { Campaign, Category } from "@/types";
import { historyStatus } from "../utils";
import { CampaignCard } from "./CampaignCard";
import { CreateCampaignForm } from "./CreateCampaignForm";

interface MyCampaignsProps {
  campaigns: Campaign[];
  categories: Category[];
  /** Terisi batasnya bila jatah kampanye aktif sudah habis. */
  reachedLimit: number | null;
  onChanged: () => Promise<void>;
}

/** Kartu kampanye seperti di beranda; kliknya membuka halaman kelola di tab baru. */
export function MyCampaigns({ campaigns: allCampaigns, categories, reachedLimit, onChanged }: MyCampaignsProps) {
  const [creating, setCreating] = useState(false);
  const campaigns = allCampaigns.filter((campaign) => historyStatus(campaign) === null);
  const hasHistory = allCampaigns.length > campaigns.length;
  const canCreate = reachedLimit === null;

  return (
    <div className="mt-6 space-y-6">
      {!canCreate && (
        <Alert tone="warning" title={`Batas ${reachedLimit} kampanye aktif tercapai`} className="mt-0">
          Anda bisa membuat kampanye baru setelah salah satunya selesai, ditutup, atau melewati batas waktu. Kampanye yang disuspend tetap dihitung.
        </Alert>
      )}

      {campaigns.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">Kampanye Saya ({campaigns.length})</h2>
          {canCreate && (
            <Button variant={creating ? "neutral" : "default"} aria-expanded={creating} onClick={() => setCreating(!creating)}>
              {creating ? <X /> : <Plus />} {creating ? "Tutup Formulir" : "Buat Kampanye"}
            </Button>
          )}
        </div>
      )}

      {canCreate && creating && <CreateCampaignForm categories={categories} onCreated={onChanged} />}

      {campaigns.length === 0 && canCreate && !creating && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Megaphone />
            </EmptyMedia>
            <EmptyTitle>{hasHistory ? "Tidak ada kampanye berjalan" : "Belum ada kampanye"}</EmptyTitle>
            <EmptyDescription>
              {hasHistory
                ? "Kampanye Anda yang lain ada di menu Riwayat Kampanye."
                : "Anda belum membuat kampanye apa pun. Mulai dengan membuat kampanye pertama Anda."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setCreating(true)}>
              <Plus /> Buat Kampanye
            </Button>
          </EmptyContent>
        </Empty>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            manageHref={`/dashboard/campaigns/${campaign.id}`}
            badge={<StatusBadge status={campaign.status} />}
          />
        ))}
      </div>
    </div>
  );
}
