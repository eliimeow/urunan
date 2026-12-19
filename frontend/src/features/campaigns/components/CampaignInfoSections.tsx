import { Info as InfoIcon, NotebookText, TextQuote, Wallet } from "lucide-react";
import { Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { FundingSummary } from "@/features/donations/components/FundingSummary";
import { formatDate, formatDateTime } from "@/lib/format";
import type { AdminCampaignDetail, Campaign } from "@/types";

/** Nama peninjau hanya dikirim backend ke admin. */
type ReviewedCampaign = Campaign & Partial<Pick<AdminCampaignDetail, "reviewed_at" | "reviewer">>;

/** Panel pendanaan dan informasi untuk dialog info kampanye, di admin maupun dashboard. */
export function CampaignOverviewSections({ campaign }: { campaign: ReviewedCampaign }) {
  return (
    <>
      <Section title="Pendanaan" icon={Wallet} tone="bg-warning">
        <div className="p-4">
          <FundingSummary campaign={campaign} />
        </div>
      </Section>
      <Section title="Informasi" icon={InfoIcon} tone="bg-info">
        <InfoGrid>
          <Info label="Kategori">{campaign.category?.name ?? "-"}</Info>
          <Info label="Batas waktu">{formatDate(campaign.deadline_at)}</Info>
          <Info label="Dibuat">{formatDateTime(campaign.created_at)}</Info>
          <Info label="Ditinjau">
            {campaign.reviewed_at ? `${formatDateTime(campaign.reviewed_at)} oleh ${campaign.reviewer?.name ?? "admin"}` : "Belum"}
          </Info>
        </InfoGrid>
      </Section>
    </>
  );
}

/** Panel ringkasan dan cerita lengkap kampanye. */
export function CampaignStorySections({ campaign }: { campaign: Pick<Campaign, "short_description" | "story"> }) {
  return (
    <>
      <Section title="Ringkasan" icon={TextQuote}>
        <TextBlock>{campaign.short_description}</TextBlock>
      </Section>
      <Section title="Cerita lengkap" icon={NotebookText}>
        <TextBlock>{campaign.story}</TextBlock>
      </Section>
    </>
  );
}
