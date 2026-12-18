import { Download } from "lucide-react";
import { useState } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";

/** Unduh semua data yang cocok dengan filter, bukan hanya halaman yang sedang tampil. */
export function ExportButton({ onExport }: { onExport: () => Promise<void> }) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      await onExport();
    } catch (err) {
      toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal mengekspor CSV.") });
    }
    setExporting(false);
  }

  return (
    <LoadingButton loading={exporting} onClick={handleExport}>
      <Download /> Export CSV
    </LoadingButton>
  );
}
