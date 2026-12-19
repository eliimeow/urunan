import { isInternalPath } from "./href";

const GOOGLE_NEXT_KEY = "urunan_google_next";
const DEFAULT_NEXT = "/dashboard";

/** Halaman masuk/daftar yang kembali ke `next` setelah berhasil. */
export function loginHref(next: string): string {
  return `/login?next=${encodeURIComponent(next)}`;
}

/** Alamat halaman yang sedang dibuka, untuk dipakai sebagai `next`. */
export function currentPath(): string {
  return window.location.pathname + window.location.search;
}

/** Hanya menerima path di situs ini, agar `?next=` tidak bisa mengarahkan pengguna ke situs lain. */
export function safeNext(value: string | null): string {
  return value && isInternalPath(value) ? value : DEFAULT_NEXT;
}

/** Login Google meninggalkan situs dan tidak membawa `?next=`, jadi tujuannya dititipkan di tab ini. */
export function setGoogleNext(next: string): void {
  sessionStorage.setItem(GOOGLE_NEXT_KEY, next);
}

export function getGoogleNext(): string {
  return safeNext(sessionStorage.getItem(GOOGLE_NEXT_KEY));
}
