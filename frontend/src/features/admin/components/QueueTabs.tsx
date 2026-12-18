import { Fragment, useState, type ReactNode } from "react";
import { Tabs } from "@/components/common/Tabs";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { QueueFilters } from "../api";
import { ExportButton } from "./ExportButton";
import { FilterSelect, type FilterOption } from "./FilterSelect";
import { SearchInput } from "./SearchInput";

export interface QueueTab {
  value: string;
  label: string;
  /** Status yang ditampilkan di tab ini, dipisah koma, sesuai filter `status` di backend. */
  statuses: string;
  /** Teks saat tab ini kosong. */
  empty: string;
}

/** Nama status di pilihan filter. */
const STATUS_LABELS: Record<string, string> = {
  open: "Baru",
  investigating: "Diselidiki",
  resolved: "Selesai",
  dismissed: "Diabaikan",
  approved: "Disetujui",
  rejected: "Ditolak",
  permanent: "Suspend Permanen",
  processed: "Sudah Cair",
  failed: "Gagal",
  completed: "Selesai",
  closed: "Ditutup",
  draft: "Draf",
};

interface QueueTabsProps {
  tabs: QueueTab[];
  /** Yang bisa dicari di daftar ini, misalnya "judul atau pemilik". */
  searchable: string;
  /** Filter khusus daftar ini, misalnya kategori atau universitas. */
  filter: { label: string; allLabel: string; options: FilterOption[] };
  exportCsv: (filters: QueueFilters) => Promise<void>;
  children: (view: { filters: QueueFilters; empty: string }) => ReactNode;
}

/**
 * Tab "Menunggu" dan "Riwayat" untuk daftar admin, beserta pencarian, filter, dan export CSV. Item yang sudah
 * diproses pindah ke Riwayat alih-alih menumpuk di antrean. Daftar dipasang ulang saat tab atau
 * filter berganti, jadi kembali ke halaman 1.
 */
export function QueueTabs({ tabs, searchable, filter, exportCsv, children }: QueueTabsProps) {
  const [value, setValue] = useState(tabs[0].value);
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const [status, setStatus] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const active = tabs.find((tab) => tab.value === value) ?? tabs[0];
  const statuses = active.statuses.split(",");
  const filters: QueueFilters = { q: query, status: status || active.statuses, filter: filterValue };

  function changeTab(next: string) {
    setValue(next);
    // Tiap tab punya status sendiri
    setStatus("");
  }

  return (
    <div>
      <div className="mb-4 space-y-3">
        <Tabs items={tabs} value={active.value} onChange={changeTab} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput
            label={`Cari ${searchable}`}
            placeholder={`Cari ${searchable}, atau nomor (#4)...`}
            value={search}
            onChange={setSearch}
          />
          <ExportButton onExport={() => exportCsv(filters)} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          {statuses.length > 1 && (
            <FilterSelect
              label="Filter status"
              allLabel="Semua status"
              options={statuses.map((item) => ({ value: item, label: STATUS_LABELS[item] ?? item }))}
              value={status}
              onChange={setStatus}
            />
          )}
          <FilterSelect {...filter} value={filterValue} onChange={setFilterValue} />
        </div>
      </div>
      <Fragment key={JSON.stringify(filters)}>
        {children({ filters, empty: query || status || filterValue ? "Tidak ada data yang cocok." : active.empty })}
      </Fragment>
    </div>
  );
}
