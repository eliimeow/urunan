import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getNavLinks } from "@/components/layout/nav-links";
import { cn } from "@/lib/utils";
import type { User } from "@/types";

/** Tautan utama di navbar; kotak penanda halaman aktif bergeser saat berpindah halaman. */
export function NavLinks({ user }: { user: User | null }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  /** Null sebelum diukur atau bila halaman ini tidak ada di navbar. */
  const [marker, setMarker] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    // Posisi juga berubah saat menu bertambah setelah masuk atau navbar muncul di layar lebar
    const observer = new ResizeObserver(() => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      setMarker(active?.offsetWidth ? { left: active.offsetLeft, width: active.offsetWidth } : null);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <nav ref={navRef} className="relative hidden items-center gap-1 md:flex">
      {marker && (
        <span
          aria-hidden="true"
          data-slot="nav-marker"
          className="absolute inset-y-0 left-0 rounded-base border-2 border-border bg-main transition-[translate,width] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ width: marker.width, translate: `${marker.left}px` }}
        />
      )}
      {getNavLinks(user).map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-base border-2 px-3 py-1.5 text-sm font-heading transition-colors",
              active && "text-main-foreground",
              // Sebelum penandanya diukur, tautan aktif memakai latarnya sendiri
              active && !marker ? "border-border bg-main transition-none" : "border-transparent hover:border-border"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
