import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface CopyButtonProps {
  value: string;
  /** Nama yang disalin, misalnya "Nomor virtual account". */
  label: string;
  /** Hanya ikon, untuk baris yang sempit. */
  compact?: boolean;
}

export function CopyButton({ value, label, compact = false }: CopyButtonProps) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.add({ type: "success", title: `${label} disalin` });
    } catch {
      toast.add({ type: "error", title: "Gagal menyalin", description: "Browser tidak mengizinkan penyalinan. Salin secara manual." });
    }
  }

  return (
    <Button variant="neutral" size={compact ? "icon" : "default"} onClick={copy} aria-label={`Salin ${label}`} className="shrink-0">
      <Copy aria-hidden="true" /> {!compact && "Salin"}
    </Button>
  );
}
