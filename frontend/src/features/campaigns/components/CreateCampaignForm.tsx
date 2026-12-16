import { FormEvent, useState } from "react";
import { Field, ImageField, SubmitButton, TextField, inputClass } from "@/components/ui/form";
import type { RunAction } from "@/hooks/useActionFeedback";
import type { Category } from "@/types";
import { createCampaign } from "../api";

interface CreateCampaignFormProps {
  categories: Category[];
  run: RunAction;
  onCreated: () => Promise<void>;
}

export function CreateCampaignForm({ categories, run, onCreated }: CreateCampaignFormProps) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [story, setStory] = useState("");
  const [targetAmount, setTargetAmount] = useState("1000000");
  const [deadline, setDeadline] = useState("");
  const [cover, setCover] = useState<File | null>(null);

  // Kategori pertama terpilih sampai pengguna memilih sendiri
  const categoryId = selectedCategory || String(categories[0]?.id ?? "");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const created = await run(
      () =>
        createCampaign({
          category_id: categoryId,
          title,
          short_description: shortDescription,
          story,
          target_amount: targetAmount,
          deadline_at: deadline,
          cover_image: cover,
        }),
      "Gagal membuat kampanye."
    );
    if (!created) return;

    setTitle("");
    setShortDescription("");
    setStory("");
    setCover(null);
    await onCreated();
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">Buat Kampanye Baru</h2>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Kategori">
          <select
            value={categoryId}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={inputClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <TextField
          label="Target Dana (Rp)"
          type="number"
          min={10000}
          required
          value={targetAmount}
          onChange={setTargetAmount}
        />
        <TextField
          label="Judul Kampanye"
          required
          maxLength={160}
          value={title}
          onChange={setTitle}
          wrapperClassName="sm:col-span-2"
        />
        <TextField
          label="Ringkasan Singkat"
          required
          maxLength={300}
          value={shortDescription}
          onChange={setShortDescription}
          wrapperClassName="sm:col-span-2"
        />
        <Field label="Cerita Lengkap" className="sm:col-span-2">
          <textarea
            required
            rows={4}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            className={inputClass}
          />
        </Field>
        <TextField label="Batas Waktu" type="date" required value={deadline} onChange={setDeadline} />
        <ImageField label="Gambar Sampul" onChange={setCover} />
        <SubmitButton>Ajukan Kampanye</SubmitButton>
      </form>
    </div>
  );
}
