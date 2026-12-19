import { LoadError } from "@/components/common/LoadError";
import { FormSkeleton } from "@/components/common/skeletons";
import { useLoad } from "@/hooks/useLoad";
import { getFaqs, updateFaqs } from "../api";
import { TextListForm } from "./TextListForm";

export function FaqConfig() {
  const { data, error, reload } = useLoad(getFaqs);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FormSkeleton />;
  return (
    <TextListForm
      initial={data.map(({ question, answer }) => ({ title: question, body: answer }))}
      name="FAQ"
      titleLabel="Pertanyaan"
      bodyLabel="Jawaban"
      description="Pertanyaan di landing page, sesuai urutan di bawah."
      emptyText="Belum ada pertanyaan. Bagian FAQ tidak tampil di landing page."
      maxItems={20}
      maxBody={1000}
      onSave={(items) => updateFaqs(items.map(({ title, body }) => ({ question: title, answer: body })))}
    />
  );
}
