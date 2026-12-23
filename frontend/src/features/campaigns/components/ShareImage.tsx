import { formatNumber, formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { campaignPhotos, fundingPercent } from "../utils";

/** Pembuat gambarnya tidak bisa membaca variabel CSS; samakan dengan globals.css bila tema berubah. */
const COLORS = { main: "#05e17a", warning: "#facc00", highlight: "#ff8fd0", paper: "#ffffff", ink: "#000000" };

/** Jenis foto yang bisa digambar next/og; WebP belum bisa. */
const PHOTO_TYPES = ["image/jpeg", "image/png"];
const PHOTO_TIMEOUT_MS = 5000;

/** Foto pertama sebagai data URL; null bila tidak ada, gagal diunduh, atau jenisnya tidak didukung. */
export async function loadSharePhoto(campaign: Campaign): Promise<string | null> {
  const [url] = campaignPhotos(campaign);
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS) });
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    if (!res.ok || !PHOTO_TYPES.includes(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

const box = (background: string, shadow = 8) => ({
  display: "flex",
  background,
  border: `5px solid ${COLORS.ink}`,
  borderRadius: 10,
  boxShadow: `${shadow}px ${shadow}px 0 ${COLORS.ink}`,
});

const shorten = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

interface ShareImageProps {
  /** Null untuk kampanye yang tidak tampil ke publik: hanya nama situsnya yang digambar. */
  campaign: Campaign | null;
  photo: string | null;
}

/** Gambar pratinjau tautan kampanye, 1200x630. Digambar next/og: hanya flexbox dan gaya inline. */
export function ShareImage({ campaign, photo }: ShareImageProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 56,
        background: COLORS.main,
        color: COLORS.ink,
        fontFamily: "Bricolage Grotesque",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 38 }}>
        <div style={{ ...box(COLORS.warning, 4), width: 64, height: 64, alignItems: "center", justifyContent: "center" }}>U</div>
        Urunan
      </div>
      {campaign ? (
        <CampaignSummary campaign={campaign} photo={photo} />
      ) : (
        <div style={{ display: "flex", fontSize: 84, lineHeight: 1.1, marginBottom: 90 }}>Gotong royong untuk kebutuhan mendesak mahasiswa</div>
      )}
    </div>
  );
}

function CampaignSummary({ campaign, photo }: { campaign: Campaign; photo: string | null }) {
  const percent = fundingPercent(campaign);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 48 }}>
        <div style={{ display: "flex", flex: 1, fontSize: campaign.title.length > 60 ? 50 : 62, lineHeight: 1.12, wordBreak: "break-word" }}>
          {shorten(campaign.title, 100)}
        </div>
        {photo ? (
          <div style={{ ...box(COLORS.paper), padding: 10, transform: "rotate(2deg)" }}>
            <img src={photo} alt="" width={340} height={250} style={{ objectFit: "cover" }} />
          </div>
        ) : (
          <div style={{ ...box(COLORS.highlight), width: 250, height: 210, alignItems: "center", justifyContent: "center", fontSize: percent < 1000 ? 88 : 56 }}>
            {formatNumber(percent)}%
          </div>
        )}
      </div>
      <div style={{ ...box(COLORS.paper), flexDirection: "column", gap: 16, padding: "22px 28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34 }}>
          <span>{formatRupiah(campaign.collected_amount)}</span>
          <span>{formatNumber(percent)}%</span>
        </div>
        <div style={{ display: "flex", height: 34, border: `4px solid ${COLORS.ink}`, borderRadius: 8, overflow: "hidden" }}>
          <div style={{ display: "flex", width: `${Math.min(100, percent)}%`, background: COLORS.warning }} />
        </div>
        <div style={{ display: "flex", fontSize: 26 }}>terkumpul dari {formatRupiah(campaign.target_amount)}</div>
      </div>
    </div>
  );
}
