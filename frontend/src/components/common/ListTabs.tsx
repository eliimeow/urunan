import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { Tabs } from "@/components/common/Tabs";
import { toast } from "@/components/ui/toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getErrorMessage } from "@/lib/errors";
import type { ListFilters } from "@/lib/filtered-list";
import { ExportButton } from "@/components/common/ExportButton";
import { FilterSelect, type FilterOption } from "@/components/common/FilterSelect";
import { SearchInput } from "@/components/common/SearchInput";

interface FilterControl {
  /** String kosong berarti semua. */
  value: string;
  onChange: (value: string) => void;
}

/** Satu filter; `param` adalah nama query di backend. Bawaannya `FilterSelect`, atau komponen sendiri lewat `render`. */
export type ListFilter = { param: string } & (
  | { label: string; allLabel: string; options: FilterOption[] }
  | { render: (control: FilterControl) => ReactNode }
);

export interface ListTab {
  value: string;
  label: string;
  /** Status yang ditampilkan di tab ini, dipisah koma, sesuai filter `status` di backend. Kosong berarti semua. */
  statuses: string;
  /** Teks saat tab ini kosong. */
  empty: string;
  /** Pengganti filter bawaan daftar di tab ini. */
  filters?: ListFilter[];
}

/** Nama status di pilihan filter. */
const STATUS_LABELS: Record<string, string> = {
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
  refunded: "Dikembalikan",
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

interface ListTabsProps {
  tabs: ListTab[];
  /** Yang bisa dicari di daftar ini, misalnya "judul atau pemilik". */
  searchable: string;
  /** Filter khusus daftar ini, misalnya kategori atau universitas. */
  filters?: ListFilter[];
  /** Bila diisi, pilihan status hanya yang benar-benar ada datanya. Harus stabil. */
  fetchStatuses?: () => Promise<string[]>;
  /** Tanpa ini, tombol export tidak tampil. */
  exportCsv?: (filters: ListFilters) => Promise<void>;
  children: (view: { filters: ListFilters; empty: string }) => ReactNode;
}

/**
 * Tab per status untuk daftar di panel admin dan riwayat pengguna, beserta pencarian, filter, dan
 * export CSV. Daftar dipasang ulang saat tab atau filter berganti, jadi kembali ke halaman 1.
 */
export function ListTabs({ tabs, searchable, filters: defaultFilters = [], fetchStatuses, exportCsv, children }: ListTabsProps) {
  const [value, setValue] = useState(tabs[0].value);
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const [status, setStatus] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [usedStatuses, setUsedStatuses] = useState<string[]>([]);
  const active = tabs.find((tab) => tab.value === value) ?? tabs[0];
  const tabStatuses = active.statuses.split(",");
  const statusOptions = fetchStatuses ? tabStatuses.filter((item) => usedStatuses.includes(item)) : tabStatuses;
  const selects = active.filters ?? defaultFilters;
  // Hanya filter yang tampil di tab ini yang ikut dikirim
  const selected = selects.map(({ param }) => [param, values[param] ?? ""]);
  const filtered = Boolean(query || status || selected.some(([, item]) => item));
  const key = JSON.stringify({ q: query, status: status || active.statuses, ...Object.fromEntries(selected) });
  const filters = useMemo<ListFilters>(() => JSON.parse(key), [key]);

  // Dimuat ulang tiap ganti tab, karena aksi di tab lain bisa memunculkan status baru
  useEffect(() => {
    if (!fetchStatuses) return;
    fetchStatuses()
      .then(setUsedStatuses)
      .catch((err) => toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal memuat pilihan filter.") }));
  }, [fetchStatuses, value]);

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
          {exportCsv && <ExportButton onExport={() => exportCsv(filters)} />}
        </div>
        {(tabStatuses.length > 1 || selects.length > 0) && (
          <div className="flex flex-col gap-3 sm:flex-row">
            {tabStatuses.length > 1 && (
              <FilterSelect
                label="Filter status"
                allLabel="Semua status"
                options={statusOptions.map((item) => ({ value: item, label: STATUS_LABELS[item] ?? item }))}
                value={status}
                onChange={setStatus}
              />
            )}
            {selects.map((item) => {
              const control: FilterControl = {
                value: values[item.param] ?? "",
                onChange: (next) => setValues((current) => ({ ...current, [item.param]: next })),
              };
              if ("render" in item) return <Fragment key={item.param}>{item.render(control)}</Fragment>;

              return <FilterSelect key={item.param} label={item.label} allLabel={item.allLabel} options={item.options} {...control} />;
            })}
          </div>
        )}
      </div>
      <Fragment key={key}>
        {children({ filters, empty: filtered ? "Tidak ada data yang cocok." : active.empty })}
      </Fragment>
    </div>
  );
}
