import { Tabs } from "@/components/ui/Tabs";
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
    <div id="kampanye" className="mt-10 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari kampanye darurat, pengobatan, atau kebutuhan mahasiswa..."
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Tabs items={items} value={category} onChange={onCategoryChange} variant="chip" />
      </div>
    </div>
  );
}
