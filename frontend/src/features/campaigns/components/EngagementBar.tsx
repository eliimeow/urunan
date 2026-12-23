import { Bookmark, Eye, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import type { Campaign, CampaignEngagement } from "@/types";
import { useCampaignEngagement } from "../useCampaignEngagement";

interface EngagementBarProps {
  campaign: Campaign;
  initial: CampaignEngagement;
  initialSaved: boolean;
}

export function EngagementBar({ campaign, initial, initialSaved }: EngagementBarProps) {
  const { engagement, views, saved, ready, react, toggleSaved, share } = useCampaignEngagement(
    campaign,
    initial,
    initialSaved
  );
  const liked = engagement.my_reaction === "like";
  const disliked = engagement.my_reaction === "dislike";

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      <span className="mr-2 inline-flex items-center gap-1.5 text-sm">
        <Eye className="size-4" aria-hidden="true" /> {formatNumber(views)} dilihat
      </span>
      <Button
        variant="noShadow"
        size="sm"
        aria-label={`Suka (${engagement.likes_count})`}
        aria-pressed={liked}
        disabled={!ready}
        onClick={() => react("like")}
        className={liked ? "bg-main" : "bg-secondary-background"}
      >
        <ThumbsUp /> {formatNumber(engagement.likes_count)}
      </Button>
      <Button
        variant="noShadow"
        size="sm"
        aria-label={`Tidak suka (${engagement.dislikes_count})`}
        aria-pressed={disliked}
        disabled={!ready}
        onClick={() => react("dislike")}
        className={disliked ? "bg-danger" : "bg-secondary-background"}
      >
        <ThumbsDown /> {formatNumber(engagement.dislikes_count)}
      </Button>
      <Button
        variant="noShadow"
        size="sm"
        aria-pressed={saved}
        disabled={!ready}
        onClick={toggleSaved}
        className={saved ? "bg-warning" : "bg-secondary-background"}
      >
        <Bookmark className={saved ? "fill-current" : undefined} /> {saved ? "Tersimpan" : "Simpan"}
      </Button>
      <Button variant="noShadow" size="sm" onClick={share} className="bg-secondary-background">
        <Share2 /> Bagikan
      </Button>
    </div>
  );
}
