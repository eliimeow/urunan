import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/types";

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
    { value: "", label: "Semua Kategori" },
    ...categories.map((cat) => ({ value: cat.slug, label: cat.name })),
  ];

  return (
    <div id="kampanye" className="mt-10 scroll-mt-24 space-y-4">
      <Input
        type="search"
        aria-label="Cari kampanye"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Cari kampanye darurat, pengobatan, atau kebutuhan mahasiswa..."
        className="h-12 px-4 shadow-shadow"
      />

      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Button
            key={item.value}
            size="xs"
            variant="noShadow"
            aria-pressed={item.value === category}
            onClick={() => onCategoryChange(item.value)}
            className={
              item.value === category
                ? "bg-foreground text-secondary-background"
                : "bg-secondary-background hover:bg-background"
            }
          >
            {item.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
