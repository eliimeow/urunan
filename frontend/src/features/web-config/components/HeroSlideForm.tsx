import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/common/Alert";
import { Combobox } from "@/components/common/Combobox";
import { Field, FileInput, INVALID_CLASS, TextField } from "@/components/common/form";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useFilePreview } from "@/hooks/useFilePreview";
import { resolveAssetUrl } from "@/lib/assets";
import { ApiError, getErrorMessage } from "@/lib/errors";
import { linkError } from "@/lib/href";
import type { HeroCta, HeroIllustration, HeroSlide } from "@/types";
import { saveHeroSlide, type HeroCampaignOption, type HeroSlideInput } from "../api";
import { LinkFields, OptionField } from "./LinkFields";

/** Batas yang sama dengan SaveHeroSlideRequest (backend). */
const MAX_CTAS_PER_PLACEMENT = 2;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const ILLUSTRATION_LABELS: Record<HeroIllustration, string> = {
  friends: "Teman bergotong royong",
  jar: "Toples donasi",
  review: "Papan verifikasi",
};
const PLACEMENT_LABELS: Record<HeroCta["placement"], string> = { content: "Sisi kiri", card: "Kartu kanan" };

const EMPTY_CTA: HeroCta = { placement: "content", label: "", target: "internal", href: "" };

const campaignHref = (campaign: HeroCampaignOption) => `/campaigns/${campaign.slug}`;
const isCampaignHref = (href: string, campaign: HeroCampaignOption) =>
  href === campaignHref(campaign) || href.startsWith(`${campaignHref(campaign)}/`);

interface HeroSlideFormProps {
  /** Slide yang diubah; null untuk slide baru. */
  slide: HeroSlide | null;
  campaigns: HeroCampaignOption[];
  onClose: () => void;
  onSaved: () => void;
}

export function HeroSlideForm({ slide, campaigns, onClose, onSaved }: HeroSlideFormProps) {
  const [form, setForm] = useState<HeroSlideInput>({
    label: slide?.label ?? "",
    headline: slide?.headline ?? "",
    headline_highlight: slide?.headline_highlight ?? "",
    description: slide?.description ?? "",
    image: null,
    remove_image: false,
    illustration: slide ? (slide.illustration ?? "") : "friends",
    campaign_id: slide?.campaign_id ? String(slide.campaign_id) : "",
    card_title: slide?.card_title ?? "",
    card_info: slide?.card_info ?? "",
    ctas: slide?.ctas ?? [EMPTY_CTA],
    is_active: slide?.is_active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const preview = useFilePreview(form.image);

  const imageUrl = preview ?? (form.remove_image ? null : resolveAssetUrl(slide?.image));
  const hasCard = Boolean(form.campaign_id || form.card_title.trim() || imageUrl);

  // Kampanye slide ini tetap terdaftar walau sudah tidak menerima donasi
  const linked = slide?.campaign;
  const options = linked && !campaigns.some(({ id }) => id === linked.id) ? [linked, ...campaigns] : campaigns;
  const campaign = options.find(({ id }) => String(id) === form.campaign_id);

  const set = <K extends keyof HeroSlideInput>(key: K, value: HeroSlideInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function setCta(index: number, changes: Partial<HeroCta>) {
    set("ctas", form.ctas.map((cta, i) => (i === index ? { ...cta, ...changes } : cta)));
  }

  /** Tombol yang menuju kampanye lama dialihkan ke yang baru; kartu tanpa tombol diberi tombol awal. */
  function selectCampaign(id: string) {
    const next = options.find((option) => String(option.id) === id);
    let ctas = form.ctas;
    if (next && campaign) {
      ctas = ctas.map((cta) =>
        isCampaignHref(cta.href, campaign)
          ? { ...cta, href: cta.href.replace(campaignHref(campaign), campaignHref(next)) }
          : cta
      );
    }
    if (next && !ctas.some((cta) => cta.placement === "card")) {
      ctas = [
        ...ctas,
        { placement: "card", label: "Donasi", target: "internal", href: `${campaignHref(next)}/donate` },
        { placement: "card", label: "Baca Cerita", target: "internal", href: campaignHref(next) },
      ];
    }
    setForm((prev) => ({ ...prev, campaign_id: id, ctas }));
  }

  function pickImage(file: File | null) {
    const error = !file
      ? ""
      : !IMAGE_TYPES.includes(file.type)
        ? "Gunakan gambar JPG, PNG, atau WebP."
        : file.size > MAX_IMAGE_BYTES
          ? "Ukuran gambar maksimal 4 MB."
          : "";
    setErrors((prev) => ({ ...prev, image: error }));
    setForm((prev) => ({ ...prev, image: error ? null : file, remove_image: file ? false : prev.remove_image }));
  }

  function validate(input: HeroSlideInput): Record<string, string> {
    const next: Record<string, string> = {};
    if (!input.label) next.label = "Label wajib diisi.";
    if (!input.headline) next.headline = "Judul utama wajib diisi.";
    if (!input.headline.endsWith(input.headline_highlight)) {
      next.headline_highlight = "Teks yang digarisbawahi harus sama dengan akhir judul.";
    }
    if (!input.description) next.description = "Deskripsi wajib diisi.";
    if (!hasCard && !input.illustration) next.illustration = "Pilih ilustrasi, gambar, atau kampanye untuk sisi kanan.";

    if (input.ctas.length === 0) next.ctas = "Tambahkan minimal satu tombol.";
    if (!hasCard && input.ctas.some((cta) => cta.placement === "card")) {
      next.ctas = "Tombol kartu membutuhkan kampanye, gambar, atau judul kartu.";
    }
    for (const placement of Object.keys(PLACEMENT_LABELS)) {
      if (input.ctas.filter((cta) => cta.placement === placement).length > MAX_CTAS_PER_PLACEMENT) {
        next.ctas = `Maksimal ${MAX_CTAS_PER_PLACEMENT} tombol di tiap sisi.`;
      }
    }
    input.ctas.forEach((cta, i) => {
      if (!cta.label) next[`ctas.${i}.label`] = "Teks tombol wajib diisi.";
      const hrefError = linkError(cta.target, cta.href);
      if (hrefError) next[`ctas.${i}.href`] = hrefError;
    });
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const input: HeroSlideInput = {
      ...form,
      label: form.label.trim(),
      headline: form.headline.trim(),
      headline_highlight: form.headline_highlight.trim(),
      description: form.description.trim(),
      card_title: form.card_title.trim(),
      card_info: form.card_info.trim(),
      ctas: form.ctas.map((cta) => ({ ...cta, label: cta.label.trim(), href: cta.href.trim() })),
    };
    const clientErrors = validate(input);
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) {
      setFormError("Periksa kembali isian yang ditandai merah.");
      return;
    }

    setSaving(true);
    try {
      const { message } = await saveHeroSlide(slide?.id ?? null, input);
      toast.add({ type: "success", title: "Berhasil", description: message });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      setFormError(getErrorMessage(err, "Gagal menyimpan slide."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <h3 className="text-lg">{slide ? "Ubah Slide" : "Tambah Slide"}</h3>

      <Fieldset legend="Sisi kiri">
        <TextField label="Label kategori" value={form.label} onChange={(v) => set("label", v)} error={errors.label} maxLength={50} />
        <TextField
          label="Teks yang digarisbawahi di akhir judul (opsional)"
          placeholder="Contoh: Terus Kuliah"
          value={form.headline_highlight}
          onChange={(v) => set("headline_highlight", v)}
          error={errors.headline_highlight}
          maxLength={16}
        />
        <TextField
          label="Judul utama"
          wrapperClassName="sm:col-span-2"
          value={form.headline}
          onChange={(v) => set("headline", v)}
          error={errors.headline}
          maxLength={90}
        />
        <Field label="Deskripsi" error={errors.description} className="sm:col-span-2">
          <Textarea
            rows={3}
            maxLength={250}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            aria-invalid={Boolean(errors.description)}
            className={errors.description && INVALID_CLASS}
          />
        </Field>
      </Fieldset>

      <Fieldset legend="Sisi kanan">
        <div className="text-sm sm:col-span-2">
          <p className="mb-2 font-heading">Kampanye (opsional)</p>
          <Combobox
            label="Kampanye"
            options={options.map(({ id, title }) => ({ value: String(id), label: title }))}
            value={form.campaign_id}
            onChange={selectCampaign}
            allLabel="Tanpa kampanye"
            searchPlaceholder="Cari kampanye..."
          />
          {errors.campaign_id && <p className="mt-1.5 text-xs text-red-700">{errors.campaign_id}</p>}
          <p className="mt-1.5 text-xs">
            Dana terkumpul, target, dan progress diambil langsung dari kampanye. Slide berhenti tampil saat kampanyenya
            tidak lagi menerima donasi.
          </p>
        </div>
        <TextField
          label="Judul kartu (opsional)"
          placeholder={campaign?.title}
          value={form.card_title}
          onChange={(v) => set("card_title", v)}
          error={errors.card_title}
          maxLength={120}
        />
        <TextField
          label="Info tambahan (opsional)"
          value={form.card_info}
          onChange={(v) => set("card_info", v)}
          error={errors.card_info}
          maxLength={120}
        />
        <Field label="Ilustrasi" error={errors.illustration}>
          <NativeSelect
            value={form.illustration}
            onChange={(e) => set("illustration", e.target.value as HeroSlideInput["illustration"])}
            className="w-full"
          >
            <NativeSelectOption value="">Tanpa ilustrasi</NativeSelectOption>
            {Object.entries(ILLUSTRATION_LABELS).map(([value, label]) => (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <div className="space-y-3">
          <Field label="Gambar kartu (JPG, PNG, WebP; maks. 4 MB)" error={errors.image}>
            <FileInput accept={IMAGE_TYPES.join(",")} aria-invalid={Boolean(errors.image)} onChange={pickImage} />
          </Field>
          {imageUrl && (
            <div className="flex items-end gap-3">
              <img
                src={imageUrl}
                alt="Pratinjau gambar slide"
                className="h-24 w-40 rounded-base border-2 border-border object-cover"
              />
              {!form.image && (
                <Button variant="neutral" size="xs" onClick={() => set("remove_image", true)}>
                  <Trash2 /> Hapus Gambar
                </Button>
              )}
            </div>
          )}
        </div>
      </Fieldset>

      <fieldset className="min-w-0 space-y-4">
        <legend className="mb-3 font-heading">Tombol dan tujuannya</legend>
        {form.ctas.map((cta, i) => (
          <div
            key={i}
            className="grid gap-4 rounded-base border-2 border-border bg-background p-4 sm:grid-cols-2 lg:grid-cols-[9rem_1fr_11rem_1.5fr_auto] lg:items-start"
          >
            <OptionField
              label="Letak"
              labels={PLACEMENT_LABELS}
              value={cta.placement}
              onChange={(placement) => setCta(i, { placement })}
            />
            <TextField
              label="Teks tombol"
              value={cta.label}
              onChange={(label) => setCta(i, { label })}
              error={errors[`ctas.${i}.label`]}
              maxLength={30}
            />
            <LinkFields
              target={cta.target}
              href={cta.href}
              onChange={(changes) => setCta(i, changes)}
              error={errors[`ctas.${i}.href`]}
              suggestions={campaign && [campaignHref(campaign), `${campaignHref(campaign)}/donate`]}
            />
            <Button
              variant="neutral"
              size="icon"
              className="lg:mt-6"
              aria-label={`Hapus tombol ${cta.label || i + 1}`}
              onClick={() => set("ctas", form.ctas.filter((_, index) => index !== i))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        {errors.ctas && <p className="text-xs text-red-700">{errors.ctas}</p>}
        {form.ctas.length < MAX_CTAS_PER_PLACEMENT * Object.keys(PLACEMENT_LABELS).length && (
          <Button variant="neutral" size="sm" onClick={() => set("ctas", [...form.ctas, EMPTY_CTA])}>
            <Plus /> Tambah Tombol
          </Button>
        )}
      </fieldset>

      <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Checkbox checked={form.is_active} onCheckedChange={(checked) => set("is_active", checked)} />
        Tampilkan di landing page
      </label>

      {formError && <Alert tone="error">{formError}</Alert>}

      <div className="flex flex-wrap gap-3">
        <LoadingButton type="submit" loading={saving}>
          Simpan Slide
        </LoadingButton>
        <Button variant="neutral" onClick={onClose} disabled={saving}>
          Batal
        </Button>
      </div>
    </form>
  );
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-heading">{legend}</legend>
      <div className="grid items-start gap-4 rounded-base border-2 border-border bg-background p-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
