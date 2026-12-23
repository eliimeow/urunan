import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadSharePhoto, ShareImage } from "@/features/campaigns/components/ShareImage";
import { getSharedCampaign } from "@/features/campaigns/shared-campaign";

export const alt = "Kampanye di Urunan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const campaign = await getSharedCampaign(slug);
  const [font, photo] = await Promise.all([
    readFile(join(process.cwd(), "src/app/fonts/BricolageGrotesque-ExtraBold.ttf")),
    campaign && loadSharePhoto(campaign),
  ]);

  return new ImageResponse(<ShareImage campaign={campaign} photo={photo} />, {
    ...size,
    fonts: [{ name: "Bricolage Grotesque", data: font, weight: 800 }],
    // Bawaannya disimpan setahun, padahal dana yang tampil terus bertambah
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
