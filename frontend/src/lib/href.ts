import type { LinkTarget } from "@/types";

/** Path di situs ini. "//situs.lain" dan "/\situs.lain" ditolak karena browser membacanya sebagai situs lain. */
export function isInternalPath(value: string): boolean {
  return /^\/(?!\/)[^\s\\]*$/.test(value);
}

/** Pesan kesalahan tautan yang diisi admin, atau undefined bila aman. Aturan yang sama ada di SafeLink (backend). */
export function linkError(target: LinkTarget, href: string): string | undefined {
  if (target === "external") {
    return /^https:\/\/\S+$/.test(href) && URL.canParse(href) ? undefined : "Isi URL lengkap yang diawali https://.";
  }
  return isInternalPath(href) || /^#[A-Za-z][^\s\\]*$/.test(href)
    ? undefined
    : 'Awali dengan "/" atau "#", misalnya /leaderboard.';
}
