import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/common/Alert";
import { getErrorMessage } from "@/lib/errors";
import type { RunAction } from "@/lib/run-action";

interface ActionResult {
  id: number;
  tone: "success" | "error";
  title: string;
  message: string;
}

/**
 * Hasil aksi sebagai alert di dalam halaman. Pasang `alert` di dekat formnya dan jalankan
 * aksi lewat `run`; halaman bergulir ke alert bila sedang di luar layar.
 */
export function useActionAlert() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const nextId = useRef(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [result]);

  function show(tone: ActionResult["tone"], title: string, message: string) {
    setResult({ id: ++nextId.current, tone, title, message });
  }

  const run: RunAction = async (action, fallbackError) => {
    setResult(null);
    try {
      const { message } = await action();
      show("success", "Berhasil", message);
      return true;
    } catch (err) {
      show("error", "Gagal", getErrorMessage(err, fallbackError));
      return false;
    }
  };

  const alert = result && (
    <div ref={ref} className="scroll-mt-24 scroll-mb-6">
      {/* key: hasil baru memulai lagi animasi dan hitung mundurnya */}
      <Alert key={result.id} tone={result.tone} title={result.title} onDismiss={() => setResult(null)}>
        {result.message}
      </Alert>
    </div>
  );

  return { alert, run, show };
}
