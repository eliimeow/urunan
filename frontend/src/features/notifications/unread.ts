import { useSyncExternalStore } from "react";
import { getUnreadCount, markNotificationsRead } from "./api";

/** Dipakai bersama oleh lonceng di navbar dan daftar di dashboard, yang tidak punya induk selain layout. */
interface UnreadState {
  count: number;
  /** Bertambah setiap ada notifikasi baru, untuk membunyikan loncengnya. */
  rings: number;
}

const EMPTY: UnreadState = { count: 0, rings: 0 };

let state = EMPTY;
/** Jawaban untuk pengguna sebelumnya, atau dari sebelum notifikasinya dibaca, tidak boleh menimpa angka terbaru. */
let version = 0;
const listeners = new Set<() => void>();

function setState(next: UnreadState): void {
  version++;
  state = next;
  listeners.forEach((listener) => listener());
}

function setCount(count: number): void {
  if (count !== state.count) setState({ count, rings: state.rings + (count > state.count ? 1 : 0) });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useUnread = (): UnreadState => useSyncExternalStore(subscribe, () => state, () => EMPTY);

export function resetUnread(): void {
  setState(EMPTY);
}

export async function refreshUnread(): Promise<void> {
  const requested = version;
  try {
    const count = await getUnreadCount();
    if (requested === version) setCount(count);
  } catch {
    // Pemeriksaan di latar belakang; dicoba lagi di putaran berikutnya
  }
}

/** Tanpa `id`, semuanya ditandai. */
export async function markRead(id?: number) {
  version++;
  const requested = version;
  const result = await markNotificationsRead(id);
  if (requested === version) setCount(result.unread_count);
  return result;
}
