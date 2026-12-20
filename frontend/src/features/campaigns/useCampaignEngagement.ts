import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthProvider";
import { getErrorMessage } from "@/lib/errors";
import { loginHref } from "@/lib/login-redirect";
import type { Campaign, CampaignEngagement, ReactionType } from "@/types";
import { reactToCampaign, recordCampaignView } from "./api";

/** Mencatat kunjungan serta mengatur suka, tidak suka, dan bagikan. */
export function useCampaignEngagement(campaign: Campaign, initial: CampaignEngagement) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [engagement, setEngagement] = useState(initial);
  const [views, setViews] = useState(campaign.views_count);
  const [reacting, setReacting] = useState(false);

  useEffect(() => {
    recordCampaignView(campaign.id)
      .then(setViews)
      .catch(() => {
        // Gagal mencatat kunjungan tidak perlu mengganggu pembaca
      });
  }, [campaign.id]);

  async function react(type: ReactionType) {
    if (!user) {
      router.push(loginHref(pathname));
      return;
    }

    setReacting(true);
    try {
      // Menekan reaksi yang sama membatalkannya
      setEngagement(await reactToCampaign(campaign.id, engagement.my_reaction === type ? null : type));
    } catch (err) {
      toast.add({
        type: "error",
        title: "Gagal",
        description: getErrorMessage(err, "Gagal menyimpan reaksi."),
      });
    } finally {
      setReacting(false);
    }
  }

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
  const canReact = !loading && !reacting;

  return { engagement, views, canReact, react, share };
}
