/** Minta alasan lewat prompt bila aksinya menolak; `fallback` dipakai bila dikosongkan. */
export function askRejectionReason(action: string, fallback: string): string | null {
  return action === "reject" ? prompt("Alasan penolakan:") || fallback : null;
}
