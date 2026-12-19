import { format } from "date-fns";
import { api, downloadPrivateFile } from "@/lib/api-client";
import type { Page } from "@/types";

/** Filter daftar. String kosong berarti tidak dipakai. */
export interface ListFilters {
  q: string;
  /** Boleh beberapa status dipisah koma, misalnya "approved,rejected". */
  status: string;
  /** Filter khusus tiap daftar, dengan nama query di backend sebagai kunci, misalnya `university` atau `tag`. */
  [param: string]: string;
}

/** Daftar berhalaman yang bisa difilter dan diekspor. */
export interface FilteredList<T> {
  list: (filters: ListFilters, page: number) => Promise<Page<T>>;
  exportCsv: (filters: ListFilters) => Promise<void>;
}

/** Buang filter yang kosong. */
export const toParams = (filters: object) =>
  new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "") as [string, string][]);

/** Unduh semua data yang cocok dengan filter, bukan hanya halaman yang sedang tampil. */
export const exportCsv = (path: string, filters: object, name: string) =>
  downloadPrivateFile(`${path}/export?${toParams(filters)}`, `${name}-${format(new Date(), "yyyy-MM-dd")}.csv`);

/** `name` adalah awal nama file CSV, dan `toPage` mengubah respons backend menjadi Page. */
export function filteredList<T, R>(path: string, name: string, toPage: (res: R) => Page<T>): FilteredList<T> {
  return {
    list: (filters, page) => api.get<R>(`${path}?${toParams({ ...filters, page: String(page) })}`).then(toPage),
    exportCsv: (filters) => exportCsv(path, filters, name),
  };
}
