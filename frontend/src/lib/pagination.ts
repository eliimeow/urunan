import type { Page, PageMeta } from "@/types";

/** Ubah respons paginator Laravel ({ data, current_page, ... }) menjadi Page. */
export function fromPaginator<T>(res: { data: T[] } & PageMeta): Page<T> {
  const { data, current_page, last_page, per_page, total } = res;
  return { items: data, meta: { current_page, last_page, per_page, total } };
}

/** Nomor halaman yang ditampilkan; null berarti ada halaman yang dilewati. */
export function visiblePages(current: number, last: number): (number | null)[] {
  const pages: (number | null)[] = [];
  for (let page = 1; page <= last; page++) {
    if (page === 1 || page === last || Math.abs(page - current) <= 1) {
      pages.push(page);
    } else if (pages[pages.length - 1] !== null) {
      pages.push(null);
    }
  }
  return pages;
}
