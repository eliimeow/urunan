import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Starburst } from "@/components/common/Decor";
import { Hint } from "@/components/common/Hint";
import { PageBackdrop } from "@/components/common/PageBackdrop";
import { Reveal } from "@/components/common/Reveal";
import { getNavLinks } from "@/components/layout/nav-links";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Card } from "@/components/ui/card";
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { User } from "@/types";

interface PanelLink<T extends string> {
  value: T;
  label: string;
  /** Judul halaman bila perlu lebih lengkap dari label menunya. */
  title?: string;
  /** Jumlah yang perlu ditindaklanjuti; tidak tampil bila 0. */
  count?: number;
}

export interface PanelItem<T extends string> extends PanelLink<T> {
  icon: LucideIcon;
}

/** Menu induk yang bisa dibuka-tutup; hanya submenunya yang membuka halaman. */
interface PanelGroup<T extends string> {
  label: string;
  icon: LucideIcon;
  items: PanelLink<T>[];
}

export type PanelEntry<T extends string> = PanelItem<T> | PanelGroup<T>;

interface PanelSidebarProps<T extends string> {
  user: User;
  label: string;
  items: PanelEntry<T>[];
  value: T;
  onChange: (value: T) => void;
}

interface PanelLayoutProps<T extends string> extends PanelSidebarProps<T> {
  title: ReactNode;
  description: ReactNode;
  /** Ilustrasi di ujung kanan kepala halaman, berdiri di tepi bawahnya; hanya tampil di layar lebar. */
  art: ReactNode;
  /** Warna latar kepala halaman. */
  headerClassName?: string;
  children: ReactNode;
}

const BADGE_CLASS = "border-2 border-border bg-warning font-heading";

/** Tinggi navbar, supaya sidebar menempel tepat di bawahnya. */
const PANEL_STYLE = { "--navbar-height": "68px", "--sidebar-width-icon": "3.25rem" } as CSSProperties;

/** Halaman dengan sidebar: bisa diciutkan di desktop dan menjadi laci di layar kecil. */
export function PanelLayout<T extends string>({
  title,
  description,
  art,
  headerClassName = "bg-main",
  children,
  ...sidebar
}: PanelLayoutProps<T>) {
  return (
    <SidebarProvider style={PANEL_STYLE} className="min-h-[calc(100svh-var(--navbar-height))]">
      <PanelSidebar {...sidebar} />
      <div className="relative isolate min-w-0 flex-1">
        <PageBackdrop />
        <div className="mx-auto max-w-5xl px-4 pt-8 pb-32">
          <Card className={cn("relative isolate flex-row items-start gap-4 p-4 sm:p-5", headerClassName)}>
            {/* Latar hias: starburst hanya di sudut yang tidak ditempati teks, jadi aman di semua lebar layar */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-clip rounded-base bg-grid">
              <Starburst className="absolute -bottom-4 -left-4 size-12 text-warning lg:-bottom-6 lg:-left-6 lg:size-20" />
            </div>
            <Hint label="Buka/tutup menu (Ctrl+B)" side="bottom">
              <SidebarTrigger className="size-10 shrink-0 bg-secondary-background" />
            </Hint>
            <div className="min-w-0 flex-1 sm:py-3">
              <Reveal as="h1" from="left" step={0} className="text-2xl break-words sm:text-3xl">
                {title}
              </Reveal>
              <Reveal from="left" step={1} className="mt-1 text-sm">
                {description}
              </Reveal>
            </div>
            {/* Margin negatif: menempel ke tepi bawah kartu dan boleh menyembul di atasnya tanpa menambah tinggi */}
            <Reveal from="right" step={2} className="-mt-12 -mb-5 hidden w-48 shrink-0 self-end lg:block">
              {art}
            </Reveal>
          </Card>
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
              {items.map((item) => "items" in item ? (
                <PanelSubmenu key={item.label} group={item} value={value} onSelect={select} />
              ) : (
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
                    <SidebarMenuBadge className={cn(BADGE_CLASS, "top-2.5! right-2")}>{item.count}</SidebarMenuBadge>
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

interface PanelSubmenuProps<T extends string> {
  group: PanelGroup<T>;
  value: T;
  onSelect: (value: T) => void;
}

/** Menu bertingkat dari neobrutalism-components: Collapsible + SidebarMenuSub. */
function PanelSubmenu<T extends string>({ group, value, onSelect }: PanelSubmenuProps<T>) {
  const { state, isMobile, setOpen } = useSidebar();
  const containsActive = group.items.some((item) => item.value === value);
  const [expanded, setExpanded] = useState(containsActive);

  // Submenu yang dipilih bisa baru ada setelah datanya selesai dimuat
  useEffect(() => {
    if (containsActive) setExpanded(true);
  }, [containsActive]);

  const total = group.items.reduce((sum, item) => sum + (item.count ?? 0), 0);
  // Sidebar yang diciutkan hanya menampilkan ikon, jadi submenunya tidak terlihat
  const iconOnly = state === "collapsed" && !isMobile;
  const visible = expanded && !iconOnly;

  function handleOpenChange(next: boolean) {
    if (iconOnly) {
      setOpen(true);
      setExpanded(true);
    } else {
      setExpanded(next);
    }
  }

  return (
    <Collapsible open={visible} onOpenChange={handleOpenChange} render={<SidebarMenuItem />}>
      <CollapsibleTrigger
        render={
          <SidebarMenuButton
            // Saat terbuka, submenu yang dipilih sudah disorot
            isActive={containsActive && !visible}
            tooltip={total ? `${group.label} (${total})` : group.label}
            className="h-10"
          />
        }
      >
        <group.icon />
        <span>{group.label}</span>
        <ChevronRight className={cn("ml-auto transition-transform group-data-[collapsible=icon]:hidden", visible && "rotate-90")} />
      </CollapsibleTrigger>
      {total > 0 && !visible && <SidebarMenuBadge className={cn(BADGE_CLASS, "top-2.5! right-8")}>{total}</SidebarMenuBadge>}
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-300 data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
        <SidebarMenuSub className="mt-2">
          {group.items.map((item) => (
            <SidebarMenuSubItem key={item.value}>
              <SidebarMenuSubButton
                render={<button type="button" />}
                isActive={item.value === value}
                aria-current={item.value === value ? "true" : undefined}
                onClick={() => onSelect(item.value)}
                title={item.label}
                className="h-9 w-full text-left"
              >
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {Boolean(item.count) && (
                  <span className={cn(BADGE_CLASS, "flex h-5 min-w-5 items-center justify-center rounded-base px-1 text-xs")}>
                    {item.count}
                  </span>
                )}
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}
