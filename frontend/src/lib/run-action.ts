import { toast } from "@/components/ui/toast";
import type { MessageResponse } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/errors";

/** Menjalankan aksi dan mengembalikan true bila berhasil. */
export type RunAction = (
  action: () => Promise<MessageResponse>,
  fallbackError: string
) => Promise<boolean>;

/** Satu toast per aksi: memproses, lalu berubah menjadi berhasil atau gagal. */
export const runAction: RunAction = async (action, fallbackError) => {
  const id = toast.add({ type: "loading", title: "Memproses..." });
  try {
    const { message } = await action();
    toast.update(id, { type: "success", title: "Berhasil", description: message });
    return true;
  } catch (err) {
    toast.update(id, {
      type: "error",
      title: "Gagal",
      description: getErrorMessage(err, fallbackError),
    });
    return false;
  }
};
