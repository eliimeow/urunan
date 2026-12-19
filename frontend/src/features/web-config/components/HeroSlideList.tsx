import { GripVertical } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { ActionButton } from "@/components/common/DataRow";
import { EmptyNote } from "@/components/common/EmptyNote";
import { StatusBadge } from "@/components/common/StatusBadge";
import type { PerformAction } from "@/features/admin/useAdminActions";
import { acceptsDonations } from "@/features/campaigns/utils";
import { cn } from "@/lib/utils";
import type { HeroSlide } from "@/types";
import { deleteHeroSlide, reorderHeroSlides, setHeroSlideActive } from "../api";
import { moved, OrderButtons } from "./OrderButtons";

interface HeroSlideListProps {
  slides: HeroSlide[];
  maxSlides: number;
  perform: PerformAction;
  onEdit: (slide: HeroSlide) => void;
  onChanged: () => Promise<void>;
}

/** Alasan kampanyenya membuat slide aktif tetap tidak tampil; aturan yang sama dengan HeroSlide::scopeVisible (backend). */
function campaignProblem(slide: HeroSlide): string | null {
  if (slide.campaign_id === null) return null;
  if (!slide.campaign) return "Tidak tampil: kampanyenya sudah dihapus.";
  return acceptsDonations(slide.campaign) ? null : "Tidak tampil: kampanyenya tidak menerima donasi.";
}

export function HeroSlideList({ slides, maxSlides, perform, onEdit, onChanged }: HeroSlideListProps) {
  // Urutan di layar mendahului server selama baris diseret
  const [order, setOrder] = useState(slides);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => setOrder(slides), [slides]);

  if (slides.length === 0) {
    return <EmptyNote>Belum ada slide. Landing page menampilkan hero bawaan sampai Anda menambahkannya.</EmptyNote>;
  }

  async function saveOrder(next: HeroSlide[]) {
    if (next.every((slide, i) => slide.id === slides[i].id)) return;

    setOrder(next);
    setSaving(true);
    const saved = await perform(() => reorderHeroSlides(next.map((slide) => slide.id)), "Urutan slide disimpan.");
    if (saved) await onChanged();
    else setOrder(slides);
    setSaving(false);
  }

  function dragOver(targetId: number) {
    if (draggedId === null || draggedId === targetId) return;
    const indexOf = (id: number) => order.findIndex((slide) => slide.id === id);
    setOrder(moved(order, indexOf(draggedId), indexOf(targetId)));
  }

  async function toggle(slide: HeroSlide) {
    const done = await perform(
      () => setHeroSlideActive(slide.id, !slide.is_active),
      slide.is_active ? "Slide dinonaktifkan." : "Slide diaktifkan."
    );
    if (done) await onChanged();
  }

  async function remove(slide: HeroSlide) {
    const confirmed = await confirmAction({
      title: "Hapus slide ini?",
      description: `"${slide.headline}" beserta gambarnya dihapus permanen. Untuk menyembunyikan sementara, nonaktifkan saja.`,
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    if (await perform(() => deleteHeroSlide(slide.id), "Slide dihapus.")) await onChanged();
  }

  const eligible = order.filter((slide) => slide.is_active && !campaignProblem(slide));

  return (
    <ol
      className="space-y-3"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        saveOrder(order);
      }}
    >
      {order.map((slide, i) => {
        const problem =
          slide.is_active &&
          (campaignProblem(slide) ??
            (eligible.indexOf(slide) >= maxSlides ? `Tidak tampil: melebihi batas ${maxSlides} slide.` : null));

        return (
          <li
            key={slide.id}
            draggable={!saving}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              setDraggedId(slide.id);
            }}
            onDragEnter={() => dragOver(slide.id)}
            onDragEnd={(e) => {
              setDraggedId(null);
              // Dilepas di luar daftar atau dibatalkan dengan Esc
              if (e.dataTransfer.dropEffect === "none") setOrder(slides);
            }}
            className={cn(
              "flex flex-col gap-4 rounded-base border-2 border-border bg-background p-4 md:flex-row md:items-center md:justify-between",
              draggedId === slide.id && "border-dashed bg-warning"
            )}
          >
            <div className="flex min-w-0 items-start gap-3">
              <GripVertical aria-hidden="true" className="mt-0.5 hidden size-5 shrink-0 cursor-grab md:block" />
              <div className="min-w-0">
                <p className="font-heading break-words">
                  {i + 1}. {slide.headline}
                </p>
                <p className="mt-1 text-sm break-words">
                  {slide.label} • {slide.campaign ? `Kampanye: ${slide.campaign.title}` : "Tanpa kampanye"} • {slide.ctas.length} tombol
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <StatusBadge status={slide.is_active ? "active" : "inactive"} />
                  {problem && <span className="font-heading">{problem}</span>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 md:shrink-0">
              <OrderButtons
                name={`slide ${slide.headline}`}
                index={i}
                count={order.length}
                disabled={saving}
                onMove={(to) => saveOrder(moved(order, i, to))}
              />
              <ActionButton tone="neutral" hint="Ubah isi, gambar, dan tombol slide" onClick={async () => onEdit(slide)}>
                Edit
              </ActionButton>
              <ActionButton
                tone={slide.is_active ? "warning" : "success"}
                hint={slide.is_active ? "Sembunyikan dari landing page" : "Tampilkan di landing page"}
                onClick={() => toggle(slide)}
              >
                {slide.is_active ? "Nonaktifkan" : "Aktifkan"}
              </ActionButton>
              <ActionButton tone="danger" hint="Hapus slide ini" onClick={() => remove(slide)}>
                Hapus
              </ActionButton>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
