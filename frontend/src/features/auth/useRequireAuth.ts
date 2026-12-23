import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { currentPath, loginHref } from "@/lib/login-redirect";
import { useAuth } from "./AuthProvider";

/** Untuk halaman yang wajib masuk: pengunjung diarahkan ke masuk/daftar, lalu kembali ke halaman ini. */
export function useRequireAuth() {
  const router = useRouter();
  const auth = useAuth();
  const { user, loading, loggedOut } = auth;
  const hadUser = useRef(false);

  useEffect(() => {
    if (user) hadUser.current = true;
    // Keluar dari halaman ini: tombol Keluar sudah membawa ke beranda, jangan ditimpa halaman masuk
    if (loading || user || (loggedOut && hadUser.current)) return;
    router.replace(loginHref(currentPath()));
  }, [loading, user, loggedOut, router]);

  return auth;
}
