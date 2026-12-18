import { LayoutGrid } from "lucide-react";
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
      <Reveal from="right">
        <Input
          type="search"
          aria-label="Cari kampanye"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari kampanye darurat, pengobatan, atau kebutuhan mahasiswa..."
          className="h-12 px-4 shadow-shadow"
        />
      </Reveal>

      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Reveal key={item.value} as="span" from="scale" className="inline-flex">
            <Button
              size="sm"
              variant="noShadow"
              aria-pressed={item.value === category}
              onClick={() => onCategoryChange(item.value)}
              className={
                item.value === category
                  ? "bg-foreground text-secondary-background"
                  : "bg-secondary-background hover:bg-background"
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
