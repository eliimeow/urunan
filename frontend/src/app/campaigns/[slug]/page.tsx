import type { Metadata } from "next";
import { headers } from "next/headers";
import { CampaignDetail } from "@/features/campaigns/components/CampaignDetail";
import { getSharedCampaign } from "@/features/campaigns/shared-campaign";

interface CampaignPageProps {
  params: Promise<{ slug: string }>;
}

/** Judul dan ringkasan saat tautannya dibagikan; gambarnya dari opengraph-image.tsx. */
export async function generateMetadata({ params }: CampaignPageProps): Promise<Metadata> {
  const { slug } = await params;
  const requestHeaders = await headers();
  // Alamat situs dibaca dari permintaannya, supaya tidak perlu variabel lingkungan sendiri
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  const origin = `${protocol}://${host}`;
  const metadataBase = URL.canParse(origin) ? new URL(origin) : undefined;

  const campaign = await getSharedCampaign(slug);
  if (!campaign) return { metadataBase };

  const { title, short_description: description } = campaign;
  return {
    metadataBase,
    title: `${title} | Urunan`,
    description,
    openGraph: { type: "website", siteName: "Urunan", locale: "id_ID", url: `/campaigns/${slug}`, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CampaignPage({ params }: CampaignPageProps) {
  const { slug } = await params;
  return <CampaignDetail key={slug} slug={slug} />;
}
