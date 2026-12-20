import { Download, Expand, Link2, Share2, X } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { saveBlob } from "@/lib/save-blob";
import { cn } from "@/lib/utils";
import type { ThankYouCard } from "@/types";
import { CARD_HEIGHT, CARD_WIDTH, cardToFile } from "../thank-you-card";
import { ThankYouCardView } from "./ThankYouCardView";

const CONFETTI_TONES = ["bg-main", "bg-warning", "bg-danger", "bg-info", "bg-highlight", "bg-accent"];
const CONFETTI = Array.from({ length: 18 }, (_, i) => {
  const angle = (2 * Math.PI * i) / 18;
  const distance = i % 2 === 0 ? 190 : 130;
  return {
    tone: CONFETTI_TONES[i % CONFETTI_TONES.length],
    style: {
      "--confetti-to": `translate(${Math.round(distance * Math.cos(angle))}px, ${Math.round(distance * Math.sin(angle))}px)`,
      animationDelay: `${300 + (i % 3) * 90}ms`,
    } as CSSProperties,
  };
});

interface ThankYouCardStudioProps {
  card: ThankYouCard;
  /** Tambahkan tombol untuk melihat kartunya dalam ukuran besar. */
  enlargeable?: boolean;
}

/** Kartu beserta pilihan privasi dan tombol simpan, bagikan, dan salin tautan. */
export function ThankYouCardStudio({ card, enlargeable = false }: ThankYouCardStudioProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  // Donasi anonim mulai tanpa nama; menampilkannya harus pilihan donaturnya sendiri
  const [showName, setShowName] = useState(!card.is_name_hidden);
  const [showAmount, setShowAmount] = useState(true);
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const [enlarged, setEnlarged] = useState(false);
  const campaignUrl = card.campaign.slug && `${window.location.origin}/campaigns/${card.campaign.slug}`;
  const view = { card, showName, showAmount };

  async function withImage(action: "save" | "share", use: (file: File) => void | Promise<void>) {
    if (!cardRef.current) return;
    setBusy(action);
    try {
      await use(await cardToFile(cardRef.current, card));
    } catch (err) {
      // AbortError: pengguna menutup menu berbagi
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Kartu gagal dibuat. Silakan coba lagi.") });
      }
    }
    setBusy(null);
  }

  const save = () =>
    withImage("save", (file) => {
      saveBlob(file, file.name);
      toast.add({ type: "success", title: "Kartu disimpan", description: "Cari gambarnya di folder unduhan Anda." });
    });

  const share = () =>
    withImage("share", async (file) => {
      const text = `Saya baru saja mendukung "${card.campaign.title}" di Urunan.${campaignUrl ? ` Yuk ikut bantu: ${campaignUrl}` : ""}`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
      // Umumnya di desktop: gambarnya disimpan dan teksnya disalin, supaya tinggal ditempel
      saveBlob(file, file.name);
      await navigator.clipboard.writeText(text);
      toast.add({
        type: "info",
        title: "Siap dibagikan",
        description: "Browser ini belum bisa berbagi gambar langsung. Kartunya sudah disimpan dan teksnya disalin; tempelkan di aplikasi pilihan Anda.",
      });
    });

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.add({ type: "success", title: "Tautan kampanye disalin" });
    } catch {
      toast.add({ type: "error", title: "Gagal", description: "Browser tidak mengizinkan penyalinan. Salin tautan dari halaman kampanye." });
    }
  }

  return (
    <div className="@container">
      <div className="grid items-center gap-6 @min-[30rem]:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="relative isolate mx-auto w-full max-w-90">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
            {CONFETTI.map(({ tone, style }, i) => (
              <span key={i} style={style} className={cn("absolute size-3 border-2 border-border opacity-0 card-confetti", tone)} />
            ))}
          </div>
          <div className="duration-300 motion-safe:animate-[icon-pop_900ms_cubic-bezier(0.34,1.3,0.64,1)_150ms_backwards] motion-safe:transition-[translate,rotate] motion-safe:hover:-translate-y-1.5 motion-safe:hover:rotate-1">
            <ThankYouCardView ref={cardRef} {...view} />
          </div>
        </div>

        <div className="space-y-5">
          <fieldset className="space-y-3 text-sm">
            <legend className="mb-2 font-heading">Yang terlihat di kartu</legend>
            <label className="flex cursor-pointer items-center gap-3">
              <Checkbox checked={showName} onCheckedChange={setShowName} /> Nama saya
            </label>
            <label className="flex cursor-pointer items-center gap-3">
              <Checkbox checked={showAmount} onCheckedChange={setShowAmount} /> Nominal donasi
            </label>
          </fieldset>
          <div className="grid gap-3">
            {enlargeable && (
              <Button variant="neutral" onClick={() => setEnlarged(true)}>
                <Expand aria-hidden="true" /> Lihat Lebih Besar
              </Button>
            )}
            <LoadingButton loading={busy === "save"} disabled={busy !== null} onClick={save}>
              {busy !== "save" && <Download aria-hidden="true" />} Simpan PNG
            </LoadingButton>
            <LoadingButton loading={busy === "share"} disabled={busy !== null} onClick={share} className="bg-warning">
              {busy !== "share" && <Share2 aria-hidden="true" />} Bagikan
            </LoadingButton>
            {campaignUrl && (
              <Button variant="neutral" onClick={() => copyLink(campaignUrl)}>
                <Link2 aria-hidden="true" /> Salin Tautan
              </Button>
            )}
          </div>
        </div>
      </div>

      <Dialog open={enlarged} onOpenChange={setEnlarged}>
        <DialogContent
          showCloseButton={false}
          style={{ width: `min(88vw, calc((100vh - 8rem) * ${CARD_WIDTH / CARD_HEIGHT}))` }}
          className="max-w-none border-0 bg-transparent p-0 shadow-none sm:max-w-none"
        >
          <DialogTitle className="sr-only">Thank You Card</DialogTitle>
          <ThankYouCardView {...view} />
          <DialogClose
            aria-label="Tutup"
            className={cn(buttonVariants({ variant: "neutral", size: "icon" }), "absolute -top-13 right-0 bg-danger")}
          >
            <X className="size-5" strokeWidth={3} aria-hidden="true" />
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
}
