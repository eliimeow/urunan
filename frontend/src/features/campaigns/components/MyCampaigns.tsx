import { Plus, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { STEP_ART } from "@/components/common/illustrations";
import { columnFrom, Reveal } from "@/components/common/Reveal";
import { FormSkeleton } from "@/components/common/skeletons";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { Campaign, Category } from "@/types";
import { historyStatus } from "../utils";
import { CampaignCard } from "./CampaignCard";

// Form dan kalendernya baru diunduh saat mahasiswa membuat kampanye; donatur tidak pernah memerlukannya
const CreateCampaignForm = dynamic(() => import("./CreateCampaignForm").then((module) => module.CreateCampaignForm), {
  loading: () => <FormSkeleton />,
});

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
          Anda bisa membuat kampanye baru setelah salah satunya selesai atau melewati batas waktu. Kampanye yang disuspend tetap dihitung.
        </Alert>
      )}

      {campaigns.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Reveal as="h2" from="left" className="text-xl">
            Kampanye Saya ({campaigns.length})
          </Reveal>
          {canCreate && (
            <Reveal from="right">
              <Button variant={creating ? "neutral" : "default"} aria-expanded={creating} onClick={() => setCreating(!creating)}>
                {creating ? <X /> : <Plus />} {creating ? "Tutup Formulir" : "Buat Kampanye"}
              </Button>
            </Reveal>
          )}
        </div>
      )}

      {canCreate && creating && (
        <Reveal from="above">
          <CreateCampaignForm categories={categories} onCreated={onChanged} />
        </Reveal>
      )}

      {campaigns.length === 0 && canCreate && !creating && (
        <Reveal from="scale">
          <Empty className="group">
            <EmptyHeader>
              <EmptyMedia>{STEP_ART.propose}</EmptyMedia>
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
        </Reveal>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((campaign, i) => (
          <Reveal key={campaign.id} from={columnFrom(i)} className="grid min-w-0">
            <CampaignCard
              campaign={campaign}
              manageHref={`/dashboard/campaigns/${campaign.id}`}
              badge={<StatusBadge status={campaign.status} />}
            />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
