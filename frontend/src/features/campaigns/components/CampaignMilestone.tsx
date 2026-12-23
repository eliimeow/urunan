import { Flag, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Confetti } from "@/components/common/Confetti";
import { Badge } from "@/components/ui/badge";
import type { Campaign } from "@/types";
import { fundingMilestone } from "../utils";

const storageKey = (campaignId: number) => `urunan_milestone_${campaignId}`;

/** Lencana saat dana melewati setengah atau seluruh target, dengan konfeti sekali per tonggak di tiap browser. */
export function CampaignMilestone({ campaign }: { campaign: Campaign }) {
  const milestone = fundingMilestone(campaign);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    if (!milestone) return;
    try {
      const key = storageKey(campaign.id);
      if (Number(localStorage.getItem(key)) >= milestone) return;
      localStorage.setItem(key, String(milestone));
      setCelebrating(true);
    } catch {
      // Penyimpanan diblokir browser: tanpa catatan, konfetinya akan muncul di setiap kunjungan
    }
  }, [campaign.id, milestone]);

  if (!milestone) return null;

  return (
    <>
      {milestone === 100 ? (
        <Badge className="bg-main font-heading">
          <Trophy aria-hidden="true" /> Target Tercapai
        </Badge>
      ) : (
        <Badge className="bg-warning font-heading">
          <Flag aria-hidden="true" /> Setengah Jalan
        </Badge>
      )}
      {celebrating && <Confetti />}
    </>
  );
}
