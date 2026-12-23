"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Hint } from "@/components/common/Hint";
import { UserAvatar } from "@/components/common/UserAvatar";
import { NavLinks } from "@/components/layout/NavLinks";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { useAuth } from "@/features/auth/AuthProvider";
import { ROLE_LABELS } from "@/lib/role";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    const confirmed = await confirmAction({
      title: "Keluar dari akun?",
      description: "Anda perlu masuk lagi untuk berdonasi atau mengelola kampanye.",
      confirmLabel: "Keluar",
    });
    if (confirmed === null) return;

    await logout();
    toast.add({ type: "info", title: "Anda telah keluar", description: "Sampai jumpa lagi!" });
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b-4 border-border bg-secondary-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-base border-2 border-border bg-main text-lg font-heading">
              U
            </span>
            {/* Setelah masuk, tombolnya lebih banyak; di ponsel sempit cukup logonya supaya navbar tidak melebihi layar */}
            <span className={cn("text-xl font-heading tracking-tight", user && "max-[419px]:sr-only")}>Urunan</span>
            <Badge className="hidden bg-warning lg:inline-flex">Mahasiswa</Badge>
          </Link>

          <NavLinks user={user} />
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {loading ? (
            <Spinner className="size-6" aria-label="Memuat akun" />
          ) : user ? (
            <>
              <NotificationBell />
              <Link href="/profile" aria-label={`Profil ${user.name}`} className="flex items-center gap-2 text-sm">
                <UserAvatar name={user.name} src={user.avatar} size="sm" />
                <span className="hidden max-w-30 truncate font-heading lg:inline">{user.name}</span>
                <Badge className="hidden uppercase lg:inline-flex">{ROLE_LABELS[user.role]}</Badge>
              </Link>
              <Hint label="Keluar dari akun ini" side="bottom">
                <Button variant="neutral" size="sm" onClick={handleLogout}>
                  Keluar
                </Button>
              </Hint>
            </>
          ) : (
            <Link href="/login" className={buttonVariants()}>
              {/* Di ponsel tersempit "Daftar" disembunyikan supaya navbar tidak melebihi layar */}
              <span>
                Masuk<span className="max-[359px]:hidden"> / Daftar</span>
              </span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
