import { FormEvent, useState } from "react";
import { AttachmentField, AttachmentListField, PROOF_FILES } from "@/components/common/AttachmentField";
import { DatePicker } from "@/components/common/DatePicker";
import { SelectInput } from "@/components/common/SelectInput";
import { Field, SubmitButton, TextField } from "@/components/common/form";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useActionAlert } from "@/hooks/useActionAlert";
import type { Category } from "@/types";
import { createCampaign } from "../api";
import { MAX_DOCUMENTS } from "../utils";

interface CreateCampaignFormProps {
  categories: Category[];
  onCreated: () => Promise<void>;
}

/** Batas waktu harus setelah hari ini (aturan yang sama di backend: `after:today`). */
function tomorrow(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 1);
  return date;
}

export function CreateCampaignForm({ categories, onCreated }: CreateCampaignFormProps) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [story, setStory] = useState("");
  const [targetAmount, setTargetAmount] = useState("1000000");
  const [deadline, setDeadline] = useState("");
  const [deadlineError, setDeadlineError] = useState<string>();
  const [cover, setCover] = useState<File | null>(null);
  const [documents, setDocuments] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const { alert, run } = useActionAlert();

  // Kategori pertama terpilih sampai pengguna memilih sendiri
  const categoryId = selectedCategory || String(categories[0]?.id ?? "");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!deadline) {
      setDeadlineError("Pilih batas waktu kampanye.");
      return;
    }
    setDeadlineError(undefined);
    setSubmitting(true);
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
          documents,
        }),
      "Gagal membuat kampanye."
    );
    setSubmitting(false);
    if (!created) return;

    setTitle("");
    setShortDescription("");
    setStory("");
    setCover(null);
    setDocuments([]);
    await onCreated();
  }

  return (
    <Card>
      <CardContent>
        <h2 className="text-xl">Buat Kampanye Baru</h2>
        {alert}
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Kategori">
            <SelectInput
              options={categories.map(({ id, name }) => ({ value: String(id), label: name }))}
              value={categoryId}
              onChange={setSelectedCategory}
            />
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
            <Textarea
              required
              rows={4}
              maxLength={20000}
              value={story}
              onChange={(e) => setStory(e.target.value)}
            />
          </Field>
          <DatePicker label="Batas Waktu" value={deadline} onChange={setDeadline} minDate={tomorrow()} error={deadlineError} />
          <AttachmentField label="Gambar Sampul (opsional)" value={cover} onChange={setCover} />
          <div className="space-y-2 sm:col-span-2">
            <AttachmentListField
              {...PROOF_FILES}
              label={`Bukti Pendukung (1 sampai ${MAX_DOCUMENTS} berkas)`}
              maxFiles={MAX_DOCUMENTS}
              required
              value={documents}
              onChange={setDocuments}
            />
            <p className="text-xs">
              Contoh: surat dokter, tagihan, atau kuitansi. Hanya dilihat admin, dan tidak bisa diubah setelah diajukan kecuali kampanye ditolak.
            </p>
          </div>
          <SubmitButton loading={submitting}>Ajukan Kampanye</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
