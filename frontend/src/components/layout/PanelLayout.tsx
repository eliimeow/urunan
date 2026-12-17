import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Hint } from "@/components/common/Hint";
import { getNavLinks } from "@/components/layout/nav-links";
import { UserAvatar } from "@/components/common/UserAvatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import type { User } from "@/types";

export interface PanelItem<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
  /** Jumlah yang perlu ditindaklanjuti; tidak tampil bila 0. */
  count?: number;
}

interface PanelSidebarProps<T extends string> {
  user: User;
  label: string;
  items: PanelItem<T>[];
  value: T;
  onChange: (value: T) => void;
}

interface PanelLayoutProps<T extends string> extends PanelSidebarProps<T> {
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
}

/** Tinggi navbar, supaya sidebar menempel tepat di bawahnya. */
const PANEL_STYLE = { "--navbar-height": "68px", "--sidebar-width-icon": "3.25rem" } as CSSProperties;

/** Halaman dengan sidebar: bisa diciutkan di desktop dan menjadi laci di layar kecil. */
export function PanelLayout<T extends string>({
  title,
  description,
  children,
  ...sidebar
}: PanelLayoutProps<T>) {
  return (
    <SidebarProvider style={PANEL_STYLE} className="min-h-[calc(100svh-var(--navbar-height))]">
      <PanelSidebar {...sidebar} />
      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="flex items-start gap-4">
            <Hint label="Buka/tutup menu (Ctrl+B)" side="bottom">
              <SidebarTrigger className="size-10 shrink-0" />
            </Hint>
            <div className="min-w-0">
              <h1 className="text-3xl">{title}</h1>
              <div className="mt-1 text-sm">{description}</div>
            </div>
          </div>
          {children}
        </div>
      </div>
    </SidebarProvider>
  );
}

function PanelSidebar<T extends string>({ user, label, items, value, onChange }: PanelSidebarProps<T>) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  function select(next: T) {
    onChange(next);
    setOpenMobile(false);
  }

  return (
    <Sidebar
      collapsible="icon"
      className="sticky top-(--navbar-height) h-[calc(100svh-var(--navbar-height))]"
    >
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-2">
              {items.map((item) => (
                <SidebarMenuItem key={item.value}>
                  <SidebarMenuButton
                    isActive={item.value === value}
                    aria-current={item.value === value ? "true" : undefined}
                    tooltip={item.count ? `${item.label} (${item.count})` : item.label}
                    onClick={() => select(item.value)}
                    className="h-10"
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {Boolean(item.count) && (
                    <SidebarMenuBadge className="top-2.5! right-2 border-2 border-border bg-warning font-heading">
                      {item.count}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Navigasi</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-2">
              {getNavLinks(user)
                .filter((link) => link.href !== pathname)
                .map((link) => (
                  <SidebarMenuItem key={link.href}>
                    <SidebarMenuButton
                      tooltip={link.label}
                      render={<Link href={link.href} />}
                      className="h-10"
                    >
                      <link.icon />
                      <span>{link.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <Hint label="Buka profil saya" side="right">
          <Link
            href="/profile"
            aria-label={`Profil ${user.name}`}
            className="flex items-center gap-3 rounded-base border-2 border-transparent p-1 transition-colors hover:border-border hover:bg-main focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none group-data-[collapsible=icon]:p-0.5"
          >
            <UserAvatar name={user.name} src={user.avatar} size="sm" />
            <div className="min-w-0 text-sm group-data-[collapsible=icon]:hidden">
              <p className="truncate font-heading">{user.name}</p>
              <p className="truncate text-xs">{user.email}</p>
            </div>
          </Link>
        </Hint>
      </SidebarFooter>
    </Sidebar>
  );
}
