"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { Hint } from "@/components/common/Hint";
import { getNavLinks } from "@/components/layout/nav-links";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/AuthProvider";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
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

  const navLinkClass = (href: string) =>
    cn(
      "rounded-base border-2 px-3 py-1.5 text-sm font-heading transition-colors",
      pathname === href ? "border-border bg-main" : "border-transparent hover:border-border"
    );

  return (
    <header className="sticky top-0 z-40 border-b-4 border-border bg-secondary-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-base border-2 border-border bg-main text-lg font-heading">
              U
            </span>
            <span className="text-xl font-heading tracking-tight">Urunan</span>
            <Badge className="hidden bg-warning lg:inline-flex">Mahasiswa</Badge>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {getNavLinks(user).map((link) => (
              <Link key={link.href} href={link.href} className={navLinkClass(link.href)}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {loading ? (
          <Spinner className="size-6" aria-label="Memuat akun" />
        ) : user ? (
          <div className="flex items-center gap-3">
            <Link href="/dashboard" aria-label={`Dashboard ${user.name}`} className="flex items-center gap-2 text-sm">
              <Avatar size="sm">
                <AvatarFallback className="bg-main font-heading">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-30 truncate font-heading sm:inline">{user.name}</span>
              <Badge className="hidden uppercase lg:inline-flex">
                {user.role === "student" ? "Mahasiswa" : user.role}
              </Badge>
            </Link>
            <Hint label="Keluar dari akun ini" side="bottom">
              <Button variant="neutral" size="sm" onClick={handleLogout}>
                Keluar
              </Button>
            </Hint>
          </div>
        ) : (
          <Link href="/login" className={buttonVariants()}>
            Masuk / Daftar
          </Link>
        )}
      </div>
    </header>
  );
}
