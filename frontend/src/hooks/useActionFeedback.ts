import { useCallback, useState } from "react";
import type { MessageResponse } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/errors";

/** Menjalankan aksi dan mengembalikan true bila berhasil. */
export type RunAction = (
  action: () => Promise<MessageResponse>,
  fallbackError: string
) => Promise<boolean>;

/** Satu pesan sukses/gagal yang dipakai bersama oleh beberapa form di satu halaman. */
export function useActionFeedback() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run: RunAction = useCallback(async (action, fallbackError) => {
    setError(null);
    setMessage(null);
    try {
      const res = await action();
      setMessage(res.message);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, fallbackError));
      return false;
    }
  }, []);

  return { message, error, run };
}
