import { useState } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { runAction } from "@/lib/run-action";
import { markRead, useUnread } from "../unread";

/** Hanya tampil selama ada yang belum dibaca. */
export function MarkAllReadButton({ onMarked }: { onMarked: () => Promise<void> }) {
  const { count } = useUnread();
  const [sending, setSending] = useState(false);

  async function markAll() {
    setSending(true);
    if (await runAction(() => markRead(), "Gagal menandai notifikasi.")) await onMarked();
    setSending(false);
  }

  if (count === 0) return null;

  return (
    <LoadingButton size="xs" variant="neutral" loading={sending} onClick={markAll}>
      Tandai semua dibaca
    </LoadingButton>
  );
}
