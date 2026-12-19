import { Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { EmptyNote } from "@/components/common/EmptyNote";
import { Field, INVALID_CLASS, TextField } from "@/components/common/form";
import { LoadError } from "@/components/common/LoadError";
import { LoadingButton } from "@/components/common/LoadingButton";
import { FormSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLoad } from "@/hooks/useLoad";
import { runAction } from "@/lib/run-action";
import type { Faq } from "@/types";
import { getFaqs, updateFaqs } from "../api";
import { moved, OrderButtons } from "./OrderButtons";

/** Batas yang sama dengan UpdateFaqsRequest (backend). */
const MAX_FAQS = 20;

export function FaqConfig() {
  const { data, error, reload } = useLoad(getFaqs);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FormSkeleton />;
  return <FaqForm initial={data} />;
}

function FaqForm({ initial }: { initial: Faq[] }) {
  // Kunci tetap per baris, agar fokus dan isi tidak tertukar saat diurutkan atau dihapus
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState(() => initial.map((faq, key) => ({ ...faq, key })));
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);

  const setRow = (index: number, changes: Partial<Faq>) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)));

  function questionError(index: number): string | undefined {
    const question = rows[index].question.trim();
    if (!question) return "Pertanyaan wajib diisi.";
    return rows.findIndex((row) => row.question.trim() === question) < index ? "Pertanyaan ini sudah ada." : undefined;
  }
  const answerError = (index: number) => (rows[index].answer.trim() ? undefined : "Jawaban wajib diisi.");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setChecked(true);
    if (rows.some((_, i) => questionError(i) || answerError(i))) return;

    setSaving(true);
    await runAction(
      () => updateFaqs(rows.map(({ question, answer }) => ({ question: question.trim(), answer: answer.trim() }))),
      "Gagal menyimpan FAQ."
    );
    setChecked(false);
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-sm">Pertanyaan di landing page, sesuai urutan di bawah. Perubahan berlaku setelah disimpan.</p>
      {rows.length === 0 && <EmptyNote>Belum ada pertanyaan. Bagian FAQ tidak tampil di landing page.</EmptyNote>}
      {rows.map((row, i) => {
        const invalidAnswer = checked ? answerError(i) : undefined;
        return (
          <div key={row.key} className="space-y-4 rounded-base border-2 border-border bg-background p-4">
            <TextField
              label={`Pertanyaan ${i + 1}`}
              value={row.question}
              onChange={(question) => setRow(i, { question })}
              error={checked ? questionError(i) : undefined}
              maxLength={150}
            />
            <Field label="Jawaban" error={invalidAnswer}>
              <Textarea
                rows={3}
                maxLength={1000}
                value={row.answer}
                onChange={(e) => setRow(i, { answer: e.target.value })}
                aria-invalid={Boolean(invalidAnswer)}
                className={invalidAnswer && INVALID_CLASS}
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <OrderButtons
                name={`pertanyaan ${i + 1}`}
                index={i}
                count={rows.length}
                disabled={saving}
                onMove={(to) => setRows(moved(rows, i, to))}
              />
              <Button
                variant="neutral"
                size="xs"
                aria-label={`Hapus pertanyaan ${i + 1}`}
                disabled={saving}
                onClick={() => setRows(rows.filter((_, index) => index !== i))}
              >
                <Trash2 /> Hapus
              </Button>
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-3">
        <LoadingButton type="submit" loading={saving}>
          Simpan FAQ
        </LoadingButton>
        {rows.length < MAX_FAQS && (
          <Button
            variant="neutral"
            disabled={saving}
            onClick={() => setRows([...rows, { question: "", answer: "", key: nextKey.current++ }])}
          >
            <Plus /> Tambah Pertanyaan
          </Button>
        )}
      </div>
    </form>
  );
}
