import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import type { LucideIcon } from "lucide-react";
import { Tabs as BaseTabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Tab memenuhi lebar pembungkusnya. */
  fullWidth?: boolean;
}

/** Deretan tombol tab; isi tiap tab diatur oleh halaman yang memakainya. */
export function Tabs<T extends string>({ items, value, onChange, fullWidth = false }: TabsProps<T>) {
  return (
    <BaseTabs value={value} onValueChange={(next) => onChange(next as T)} className={cn(!fullWidth && "w-auto")}>
      <TabsList
        className={cn(
          "relative h-auto max-w-full flex-wrap justify-start gap-1 bg-secondary-background",
          fullWidth && "flex"
        )}
      >
        {/* Kotak tab terpilih; bergeser ke tab baru, jadi latar bawaan tabnya dimatikan */}
        <TabsPrimitive.Indicator
          renderBeforeHydration
          className="absolute top-0 left-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-base border-2 border-border bg-main transition-[translate,width,height] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        />
        {items.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            className={cn("px-3 py-1.5 data-active:border-transparent data-active:bg-transparent", fullWidth && "flex-1")}
          >
            {item.icon && <item.icon aria-hidden="true" />}
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </BaseTabs>
  );
}
