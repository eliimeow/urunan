import { useState, type FormEvent } from "react";
import { TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Checkbox } from "@/components/ui/checkbox";
import { runAction } from "@/lib/run-action";
import type { HeroSettings } from "@/types";
import { updateHeroSettings } from "../api";

/** Batas yang sama dengan UpdateHeroSettingsRequest (backend). */
const INTERVAL = { min: 3, max: 30 };
const MAX_SLIDES = { min: 1, max: 10 };

function rangeError(value: string, { min, max }: { min: number; max: number }): string | undefined {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? undefined : `Isi angka ${min} sampai ${max}.`;
}

export function HeroSettingsForm({ settings, onSaved }: { settings: HeroSettings; onSaved: () => Promise<void> }) {
  const [autoplay, setAutoplay] = useState(settings.autoplay);
  const [interval, setInterval] = useState(String(settings.interval_seconds));
  const [maxSlides, setMaxSlides] = useState(String(settings.max_slides));
  const [saving, setSaving] = useState(false);

  const intervalError = rangeError(interval, INTERVAL);
  const maxSlidesError = rangeError(maxSlides, MAX_SLIDES);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (intervalError || maxSlidesError) return;

    setSaving(true);
    const saved = await runAction(
      () => updateHeroSettings({ autoplay, interval_seconds: Number(interval), max_slides: Number(maxSlides) }),
      "Gagal menyimpan pengaturan."
    );
    if (saved) await onSaved();
    setSaving(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-base border-2 border-border bg-background p-4"
    >
      <h3 className="text-lg">Pengaturan Hero Carousel</h3>
      <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Checkbox checked={autoplay} onCheckedChange={setAutoplay} />
        Ganti slide otomatis
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Interval pergantian (detik)"
          type="number"
          {...INTERVAL}
          disabled={!autoplay}
          value={interval}
          onChange={setInterval}
          error={intervalError}
        />
        <TextField
          label="Jumlah maksimal slide yang tampil"
          type="number"
          {...MAX_SLIDES}
          value={maxSlides}
          onChange={setMaxSlides}
          error={maxSlidesError}
        />
      </div>
      <LoadingButton type="submit" loading={saving}>
        Simpan Pengaturan
      </LoadingButton>
    </form>
  );
}
