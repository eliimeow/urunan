import Link from "next/link";
import { Hint } from "@/components/common/Hint";
import { Reveal } from "@/components/common/Reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Campaign, CampaignEngagement } from "@/types";
import { isPublished } from "../utils";
import { CampaignGallery } from "./CampaignGallery";
import { EngagementBar } from "./EngagementBar";

interface CampaignHeaderProps {
  campaign: Campaign;
  engagement: CampaignEngagement;
  onReport: () => void;
}

export function CampaignHeader({ campaign, engagement, onReport }: CampaignHeaderProps) {
  const student = campaign.user?.student_profile;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CampaignGallery campaign={campaign} />

      <div className="p-6">
        <Reveal from="left" className="flex flex-wrap items-center gap-2">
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
        </Reveal>

        <Reveal as="h1" from="left" className="mt-3 text-2xl md:text-4xl">
          {campaign.title}
        </Reveal>
        <Reveal as="p" from="left" className="mt-2">
          {campaign.short_description}
        </Reveal>

        <Reveal>
          <EngagementBar campaign={campaign} initial={engagement} />
        </Reveal>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-border pt-4 text-sm">
          <div>
            Penggalang dana:{" "}
            {isPublished(campaign) ? (
              <Link href={`/fundraisers/${campaign.user_id}`} className="font-heading text-link underline">
                {campaign.user?.name}
              </Link>
            ) : (
              <span className="font-heading">{campaign.user?.name}</span>
            )}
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
