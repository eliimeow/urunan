import { Hint } from "@/components/common/Hint";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";
import type { Campaign } from "@/types";
import { coverColor } from "../utils";

interface CampaignHeaderProps {
  campaign: Campaign;
  onReport: () => void;
}

export function CampaignHeader({ campaign, onReport }: CampaignHeaderProps) {
  const coverUrl = resolveAssetUrl(campaign.cover_image);
  const student = campaign.user?.student_profile;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className={cn("h-64 w-full border-b-2 border-border sm:h-80", coverColor(campaign))}>
        {coverUrl ? (
          <img src={coverUrl} alt={campaign.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center">
            <p className="text-3xl font-heading">{student?.university ?? campaign.category?.name}</p>
          </div>
        )}
      </div>

      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-warning">{campaign.category?.name}</Badge>
          {student?.verification_status === "approved" && (
            <Hint label="KTM dan identitas sudah diperiksa admin">
              <span>
                <Badge className="bg-main whitespace-normal">
                  Mahasiswa Terverifikasi &bull; {student.university}
                </Badge>
              </span>
            </Hint>
          )}
        </div>

        <h1 className="mt-3 text-2xl md:text-4xl">{campaign.title}</h1>
        <p className="mt-2">{campaign.short_description}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-border pt-4 text-sm">
          <div>
            Penggalang dana: <span className="font-heading">{campaign.user?.name}</span>
            {student?.major && <span> ({student.major})</span>}
          </div>
          <Hint label="Ada yang janggal? Beri tahu tim moderasi">
            <Button variant="neutral" size="xs" onClick={onReport}>
              Laporkan Kampanye
            </Button>
          </Hint>
        </div>
      </div>
    </Card>
  );
}
