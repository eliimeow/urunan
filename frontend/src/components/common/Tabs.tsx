import { Tabs as BaseTabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface TabItem<T extends string> {
  value: T;
  label: string;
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
          "h-auto max-w-full flex-wrap justify-start gap-1 bg-secondary-background",
          fullWidth && "flex"
        )}
      >
        {items.map((item) => (
          <TabsTrigger key={item.value} value={item.value} className={cn("px-3 py-1.5", fullWidth && "flex-1")}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </BaseTabs>
  );
}
