import { Megaphone, Plus } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/common/Alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { Campaign, Category } from "@/types";
import { CreateCampaignForm } from "./CreateCampaignForm";
import { MyCampaignItem } from "./MyCampaignItem";

interface MyCampaignsProps {
  campaigns: Campaign[];
  categories: Category[];
  /** Terisi batasnya bila jatah kampanye aktif sudah habis. */
  reachedLimit: number | null;
  onChanged: () => Promise<void>;
}

export function MyCampaigns({ campaigns, categories, reachedLimit, onChanged }: MyCampaignsProps) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  // Akun tanpa kampanye melihat ajakan dulu; formulir baru tampil setelah tombolnya diklik
  const showEmpty = campaigns.length === 0 && !creating;

  return (
    <div className="mt-6 space-y-6">
      {reachedLimit !== null ? (
        <Alert tone="warning" title={`Batas ${reachedLimit} kampanye aktif tercapai`} className="mt-0">
          Anda bisa membuat kampanye baru setelah salah satunya selesai, ditutup, atau melewati batas waktu. Kampanye yang disuspend tetap dihitung.
        </Alert>
      ) : showEmpty ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Megaphone />
            </EmptyMedia>
            <EmptyTitle>Belum ada kampanye</EmptyTitle>
            <EmptyDescription>Anda belum membuat kampanye apa pun. Mulai dengan membuat kampanye pertama Anda.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setCreating(true)}>
              <Plus /> Buat Kampanye
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <CreateCampaignForm categories={categories} onCreated={onChanged} />
      )}

      <div className="space-y-4">
        {campaigns.map((campaign) => (
          <MyCampaignItem
            key={campaign.id}
            campaign={campaign}
            open={openId === campaign.id}
            onToggle={() => setOpenId(openId === campaign.id ? null : campaign.id)}
            onChanged={onChanged}
          />
        ))}
      </div>
    </div>
  );
}
