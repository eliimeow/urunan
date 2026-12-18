import { Alert } from "@/components/common/Alert";
import { Reveal } from "@/components/common/Reveal";
import { Button } from "@/components/ui/button";

/** Pengganti isi halaman saat datanya gagal dimuat. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <Reveal>
        <Alert tone="error" title="Gagal memuat halaman">
          {message}
          <Button variant="neutral" size="xs" onClick={onRetry} className="mt-2">
            Coba lagi
          </Button>
        </Alert>
      </Reveal>
    </div>
  );
}
