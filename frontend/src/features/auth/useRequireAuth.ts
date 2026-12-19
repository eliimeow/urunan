import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { currentPath, loginHref } from "@/lib/login-redirect";
import { useAuth } from "./AuthProvider";

/** Untuk halaman yang wajib masuk: pengunjung diarahkan ke masuk/daftar, lalu kembali ke halaman ini. */
export function useRequireAuth() {
  const router = useRouter();
  const auth = useAuth();
  const { user, loading } = auth;

  useEffect(() => {
    if (!loading && !user) router.replace(loginHref(currentPath()));
  }, [loading, user, router]);

  return auth;
}
