import { Plus } from "lucide-react";
import { useState } from "react";
import { LoadError } from "@/components/common/LoadError";
import { ListSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import type { PerformAction } from "@/features/admin/useAdminActions";
import { useLoad } from "@/hooks/useLoad";
import type { HeroSlide } from "@/types";
import { getHeroConfig } from "../api";
import { HeroSettingsForm } from "./HeroSettingsForm";
import { HeroSlideForm } from "./HeroSlideForm";
import { HeroSlideList } from "./HeroSlideList";

/** Submenu Hero Carousel: pengaturan, daftar slide, dan form slidenya. */
export function HeroCarouselConfig({ perform }: { perform: PerformAction }) {
  const { data, error, reload } = useLoad(getHeroConfig);
  /** null: menambah slide baru; undefined: form tertutup. */
  const [editing, setEditing] = useState<HeroSlide | null | undefined>(undefined);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <ListSkeleton />;

  if (editing !== undefined) {
    return (
      <HeroSlideForm
        slide={editing}
        campaigns={data.campaigns}
        onClose={() => setEditing(undefined)}
        onSaved={() => {
          setEditing(undefined);
          reload();
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <HeroSettingsForm settings={data.settings} onSaved={reload} />
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg">Slide Hero</h3>
            <p className="text-sm">Seret baris atau pakai tombol panah untuk mengatur urutan tampil.</p>
          </div>
          <Button onClick={() => setEditing(null)}>
            <Plus /> Tambah Slide
          </Button>
        </div>
        <HeroSlideList
          slides={data.slides}
          maxSlides={data.settings.max_slides}
          perform={perform}
          onEdit={setEditing}
          onChanged={reload}
        />
      </section>
    </div>
  );
}
