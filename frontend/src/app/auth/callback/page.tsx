"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadingState } from "@/components/common/Loading";
import { Reveal } from "@/components/common/Reveal";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthProvider";
import { getGoogleNext, loginHref } from "@/lib/login-redirect";
import { setAppealToken } from "@/lib/token-storage";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const { loginWithToken } = useAuth();

  useEffect(() => {
    // Dikirim lewat hash, karena hash tidak ikut tercatat di log server maupun header Referer
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("token");
    const next = getGoogleNext();
    const failedHref = `${loginHref(next)}&error=google`;
    if (!token) {
      router.replace(failedHref);
      return;
    }

    // Akun yang disuspend mendapat token khusus banding, bukan sesi login
    if (params.get("suspended") === "1") {
      setAppealToken(token);
      router.replace("/suspended");
      return;
    }

    loginWithToken(token)
      .then(() => {
        if (params.get("password_reset") === "1") {
          toast.add({
            type: "info",
            title: "Password lama dinonaktifkan",
            description: "Email ini baru terbukti milik Anda lewat Google. Buat password baru di Pengaturan Akun bila perlu.",
            timeout: 12_000,
          });
        }
        router.replace(next);
      })
      .catch(() => router.replace(failedHref));
  }, [loginWithToken, router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Reveal from="scale">
        <Card>
          <LoadingState label="Menyelesaikan login Google..." className="py-4" />
        </Card>
      </Reveal>
    </div>
  );
}
