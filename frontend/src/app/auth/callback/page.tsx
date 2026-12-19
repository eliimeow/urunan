"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { LoadingState } from "@/components/common/Loading";
import { Reveal } from "@/components/common/Reveal";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/AuthProvider";
import { getGoogleNext, loginHref } from "@/lib/login-redirect";
import { setAppealToken } from "@/lib/token-storage";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithToken } = useAuth();

  useEffect(() => {
    const token = searchParams.get("token");
    const next = getGoogleNext();
    const failedHref = `${loginHref(next)}&error=google`;
    if (!token) {
      router.replace(failedHref);
      return;
    }

    // Akun yang disuspend mendapat token khusus banding, bukan sesi login
    if (searchParams.get("suspended") === "1") {
      setAppealToken(token);
      router.replace("/suspended");
      return;
    }

    loginWithToken(token)
      .then(() => router.replace(next))
      .catch(() => router.replace(failedHref));
  }, [searchParams, loginWithToken, router]);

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

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <CallbackHandler />
    </Suspense>
  );
}
