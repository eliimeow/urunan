import { LayoutGrid, Search, X } from "lucide-react";
import { Reveal } from "@/components/common/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/types";
import { categoryIcon } from "../category-icon";

interface CampaignFiltersProps {
  categories: Category[];
  category: string;
  search: string;
  onCategoryChange: (slug: string) => void;
  onSearchChange: (search: string) => void;
}

export function CampaignFilters({
  categories,
  category,
  search,
  onCategoryChange,
  onSearchChange,
}: CampaignFiltersProps) {
  const items = [
    { value: "", label: "Semua Kategori", icon: LayoutGrid },
    ...categories.map((cat) => ({ value: cat.slug, label: cat.name, icon: categoryIcon(cat) })),
  ];

  return (
    <div className="space-y-4">
      <Reveal from="right" className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2" aria-hidden="true" />
        <Input
          type="search"
          aria-label="Cari kampanye"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari nama atau kebutuhan..."
          // Tombol hapus bawaan browser diganti tombol di bawah, yang bisa dijangkau keyboard
          className="h-13 pr-13 pl-12 text-base shadow-shadow [&::-webkit-search-cancel-button]:hidden"
        />
        {search && (
          <Button
            variant="noShadow"
            size="icon-sm"
            aria-label="Hapus pencarian"
            onClick={() => onSearchChange("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 bg-warning"
          >
            <X />
          </Button>
        )}
      </Reveal>

      {/* Di ponsel satu baris yang digeser, supaya kampanye tidak terdorong jauh ke bawah */}
      <div
        role="group"
        aria-label="Kategori kampanye"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {items.map((item) => (
          <Reveal key={item.value} as="span" from="scale" className="inline-flex shrink-0">
            <Button
              variant="noShadow"
              aria-pressed={item.value === category}
              onClick={() => onCategoryChange(item.value)}
              className={
                item.value === category
                  ? "h-11 bg-foreground text-secondary-background sm:h-10"
                  : "h-11 bg-secondary-background hover:bg-warning sm:h-10"
              }
            >
              <item.icon aria-hidden="true" />
              {item.label}
            </Button>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
