import { API_URL } from "./config";

/** Ubah path file dari backend (misalnya /storage/...) menjadi URL lengkap. */
export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
