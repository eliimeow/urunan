"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useAuth } from "@/features/auth/AuthProvider";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithToken } = useAuth();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      router.replace("/login?error=google");
      return;
    }

    loginWithToken(token)
      .then(() => router.replace("/dashboard"))
      .catch(() => router.replace("/login?error=google"));
  }, [searchParams, loginWithToken, router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-center shadow-sm">
        <p className="text-sm font-semibold text-slate-800">Menyelesaikan login Google...</p>
        <p className="mt-1 text-xs text-slate-500">Mohon tunggu sebentar.</p>
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Memuat...</div>}>
      <CallbackHandler />
    </Suspense>
  );
}
