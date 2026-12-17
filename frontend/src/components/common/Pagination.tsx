import { ChevronLeft, ChevronRight } from "lucide-react";
import { Hint } from "@/components/common/Hint";
import { Button } from "@/components/ui/button";
import {
  Pagination as BasePagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/components/ui/pagination";
import { visiblePages } from "@/lib/pagination";
import type { PageMeta } from "@/types";

interface PaginationProps {
  meta: PageMeta;
  disabled?: boolean;
  onChange: (page: number) => void;
}

export function Pagination({ meta, disabled = false, onChange }: PaginationProps) {
  const { current_page: page, last_page: lastPage, per_page: perPage, total } = meta;
  if (total === 0) return null;

  const first = (page - 1) * perPage + 1;

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-4 text-sm sm:flex-row">
      <span>
        Menampilkan {first}–{Math.min(page * perPage, total)} dari {total} data
      </span>
      <BasePagination aria-label="Navigasi halaman" className="mx-0 w-auto">
        <PaginationContent className="gap-2">
          <PaginationItem>
            <Hint label="Halaman sebelumnya">
              <Button
                variant="neutral"
                size="icon-sm"
                aria-label="Halaman sebelumnya"
                disabled={disabled || page <= 1}
                onClick={() => onChange(page - 1)}
              >
                <ChevronLeft />
              </Button>
            </Hint>
          </PaginationItem>
          {visiblePages(page, lastPage).map((item, index) => (
            <PaginationItem key={item ?? `gap-${index}`}>
              {item === null ? (
                <PaginationEllipsis />
              ) : (
                <Button
                  variant={item === page ? "noShadow" : "neutral"}
                  size="icon-sm"
                  aria-label={`Halaman ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  disabled={disabled}
                  onClick={() => item !== page && onChange(item)}
                >
                  {item}
                </Button>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <Hint label="Halaman berikutnya">
              <Button
                variant="neutral"
                size="icon-sm"
                aria-label="Halaman berikutnya"
                disabled={disabled || page >= lastPage}
                onClick={() => onChange(page + 1)}
              >
                <ChevronRight />
              </Button>
            </Hint>
          </PaginationItem>
        </PaginationContent>
      </BasePagination>
    </div>
  );
}
