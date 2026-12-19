import { LoadError } from "@/components/common/LoadError";
import { FormSkeleton } from "@/components/common/skeletons";
import { useLoad } from "@/hooks/useLoad";
import { getTerms, updateTerms } from "../api";
import { TextListForm } from "./TextListForm";

export function TermsConfig() {
  const { data, error, reload } = useLoad(getTerms);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (!data) return <FormSkeleton />;
  return (
    <TextListForm
      initial={data.terms}
      name="Ketentuan"
      titleLabel="Judul"
      bodyLabel="Isi"
      description="Isi halaman Syarat & Ketentuan, sesuai urutan di bawah."
      emptyText="Tambahkan minimal satu bagian sebelum menyimpan."
      maxItems={30}
      maxBody={3000}
      onSave={updateTerms}
    />
  );
}
