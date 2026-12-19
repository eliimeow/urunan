import { isValidElement, useRef, type ReactNode } from "react";
import { Alert } from "@/components/common/Alert";
import { EmptyNote } from "@/components/common/EmptyNote";
import { LoadingOverlay } from "@/components/common/Loading";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Pagination } from "@/components/common/Pagination";
import { Reveal, type RevealFrom } from "@/components/common/Reveal";
import { ListSkeleton } from "@/components/common/skeletons";
import type { PagedListState } from "@/hooks/usePagedList";

interface PagedListProps<T> {
  list: PagedListState<T>;
  emptyText: ReactNode;
  className?: string;
  /** Kerangka saat data pertama dimuat; bawaannya daftar baris. */
  skeleton?: ReactNode;
  renderItem: (item: T) => ReactNode;
  /** Arah masuk tiap item; bawaannya dari kiri. */
  itemFrom?: (index: number) => RevealFrom;
  /** Kelas pembungkus tiap item. */
  itemClassName?: string;
}

/** Kerangka daftar berhalaman: status memuat, gagal, kosong, dan navigasi halaman. */
export function PagedList<T>({
  list,
  emptyText,
  className = "space-y-3",
  skeleton,
  renderItem,
  itemFrom = () => "left",
  itemClassName,
}: PagedListProps<T>) {
  const { items, meta, loading, error, setPage, reload } = list;
  const topRef = useRef<HTMLDivElement>(null);

  function changePage(page: number) {
    setPage(page);
    // Kembali ke awal daftar bila sudah tergulir melewatinya
    if (topRef.current && topRef.current.getBoundingClientRect().top < 0) {
      topRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <div ref={topRef} className="scroll-mt-24">
      {error && (
        <Alert tone="error" className="mt-0 mb-4">
          {error}
          <LoadingButton variant="neutral" size="xs" onClick={reload} loading={loading} className="mt-2">
            Coba lagi
          </LoadingButton>
        </Alert>
      )}
      {!meta && loading && !error && (skeleton ?? <ListSkeleton />)}
      {meta && (
        <LoadingOverlay loading={loading}>
          {items.length === 0 ? (
            <EmptyNote>{emptyText}</EmptyNote>
          ) : (
            <div className={className}>
              {items.map((item, i) => {
                const node = renderItem(item);
                return (
                  // key dari itemnya, agar baris yang sama tidak beranimasi ulang saat data dimuat ulang
                  <Reveal key={isValidElement(node) ? node.key : i} from={itemFrom(i)} className={itemClassName}>
                    {node}
                  </Reveal>
                );
              })}
            </div>
          )}
        </LoadingOverlay>
      )}
      {meta && <Pagination meta={meta} disabled={loading} onChange={changePage} />}
    </div>
  );
}
