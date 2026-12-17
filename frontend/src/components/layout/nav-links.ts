import { Compass, LayoutDashboard, ShieldCheck, Trophy, type LucideIcon } from "lucide-react";
import type { User } from "@/types";

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Tautan utama sesuai peran, dipakai navbar dan sidebar. */
export function getNavLinks(user: User | null): NavLink[] {
  const links: NavLink[] = [
    { href: "/", label: "Jelajah", icon: Compass },
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  ];
  if (user) links.push({ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard });
  if (user?.role === "admin") links.push({ href: "/admin", label: "Admin Panel", icon: ShieldCheck });
  return links;
}
