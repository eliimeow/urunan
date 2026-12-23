import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthProvider";
import { getErrorMessage } from "@/lib/errors";
import { loginHref } from "@/lib/login-redirect";
import type { Campaign, CampaignEngagement, ReactionType } from "@/types";
import { reactToCampaign, recordCampaignView, saveCampaign } from "./api";

/** Mencatat kunjungan serta mengatur suka, tidak suka, simpan, dan bagikan. */
export function useCampaignEngagement(campaign: Campaign, initial: CampaignEngagement, initialSaved: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [engagement, setEngagement] = useState(initial);
  const [views, setViews] = useState(campaign.views_count);
  const [saved, setSaved] = useState(initialSaved);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    recordCampaignView(campaign.id)
      .then(setViews)
      .catch(() => {
        // Gagal mencatat kunjungan tidak perlu mengganggu pembaca
      });
  }, [campaign.id]);

  /** Tamu diarahkan masuk dulu, lalu kembali ke kampanye ini. */
  async function sendAsUser(action: () => Promise<void>, fallbackError: string) {
    if (!user) {
      router.push(loginHref(pathname));
      return;
    }

    setSending(true);
    try {
      await action();
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, fallbackError) });
    } finally {
      setSending(false);
    }
  }

  const react = (type: ReactionType) =>
    sendAsUser(async () => {
      // Menekan reaksi yang sama membatalkannya
      setEngagement(await reactToCampaign(campaign.id, engagement.my_reaction === type ? null : type));
    }, "Gagal menyimpan reaksi.");

  const toggleSaved = () =>
    sendAsUser(async () => {
      const result = await saveCampaign(campaign.id, !saved);
      setSaved(result.is_saved);
      toast.add({ type: "success", title: result.is_saved ? "Tersimpan" : "Dihapus", description: result.message });
    }, "Gagal menyimpan kampanye.");

  async function share() {
    const url = window.location.origin + pathname;
    try {
      if (navigator.share) {
        await navigator.share({ title: campaign.title, text: campaign.short_description, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.add({ type: "success", title: "Tautan disalin", description: "Siap dibagikan ke teman Anda." });
      }
    } catch (err) {
      // Pengguna menutup dialog bagikan
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.add({ type: "error", title: "Gagal membagikan", description: url });
    }
  }

  // Selama sesi dimuat, pengguna yang sudah masuk belum bisa dibedakan dari tamu
  const ready = !loading && !sending;

  return { engagement, views, saved, ready, react, toggleSaved, share };
}
