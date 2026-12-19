import { useState, type FormEvent } from "react";
import { TextField } from "@/components/common/form";
import { LoadError } from "@/components/common/LoadError";
import { LoadingButton } from "@/components/common/LoadingButton";
import { FormSkeleton } from "@/components/common/skeletons";
import { Checkbox } from "@/components/ui/checkbox";
import { useLoad } from "@/hooks/useLoad";
import { runAction } from "@/lib/run-action";
import type { MarqueeSettings } from "@/types";
import { getMarquee, updateMarquee } from "../api";
import { rangeError } from "../range-error";
import { OptionField } from "./LinkFields";

/** Batas yang sama dengan UpdateMarqueeRequest (backend). */
const LIMIT = { min: 1, max: 30 };

const SORT_LABELS: Record<MarqueeSettings["sort"], string> = {
  latest: "Paling baru",
  highest: "Nominal tertinggi",
  random: "Acak setiap halaman dimuat",
};
const PERIOD_LABELS: Record<MarqueeSettings["period"], string> = {
  all: "Sepanjang masa",
  month: "30 hari terakhir",
  week: "7 hari terakhir",
  day: "24 jam terakhir",
};
const SPEED_LABELS: Record<MarqueeSettings["speed"], string> = { slow: "Lambat", normal: "Normal", fast: "Cepat" };

export function MarqueeConfig() {
  const { data, error, reload } = useLoad(getMarquee);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FormSkeleton />;
  return <MarqueeForm initial={data} />;
}

function MarqueeForm({ initial }: { initial: MarqueeSettings }) {
  const [form, setForm] = useState({ ...initial, limit: String(initial.limit) });
  const [saving, setSaving] = useState(false);

  const set = (changes: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...changes }));
  const limitError = rangeError(form.limit, LIMIT);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (limitError) return;

    setSaving(true);
    await runAction(() => updateMarquee({ ...form, limit: Number(form.limit) }), "Gagal menyimpan marquee donasi.");
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-base border-2 border-border bg-background p-4">
      <p className="text-sm">Pita berjalan berisi donasi di bawah hero landing page.</p>
      <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Checkbox checked={form.is_active} onCheckedChange={(is_active) => set({ is_active })} />
        Tampilkan marquee donasi
      </label>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <OptionField label="Donasi yang dipilih" labels={SORT_LABELS} value={form.sort} onChange={(sort) => set({ sort })} />
        <OptionField label="Periode" labels={PERIOD_LABELS} value={form.period} onChange={(period) => set({ period })} />
        <TextField
          label="Jumlah donasi"
          type="number"
          {...LIMIT}
          value={form.limit}
          onChange={(limit) => set({ limit })}
          error={limitError}
        />
        <OptionField label="Kecepatan" labels={SPEED_LABELS} value={form.speed} onChange={(speed) => set({ speed })} />
      </div>
      <p className="text-xs">Bila tidak ada donasi pada periode yang dipilih, marquee tidak tampil.</p>
      <LoadingButton type="submit" loading={saving}>
        Simpan Marquee
      </LoadingButton>
    </form>
  );
}
