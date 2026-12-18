import { Fragment, useState, type ReactNode } from "react";
import { Tabs } from "@/components/common/Tabs";

export interface QueueTab {
  value: string;
  label: string;
  /** Status yang ditampilkan di tab ini, dipisah koma, sesuai filter `status` di backend. */
  statuses: string;
  /** Teks saat tab ini kosong. */
  empty: string;
}

interface QueueTabsProps {
  tabs: QueueTab[];
  children: (tab: QueueTab) => ReactNode;
}

/**
 * Tab "Menunggu" dan "Riwayat" untuk daftar admin. Item yang sudah diproses pindah ke Riwayat
 * alih-alih menumpuk di antrean. Daftar dipasang ulang saat tab berganti, jadi kembali ke halaman 1.
 */
export function QueueTabs({ tabs, children }: QueueTabsProps) {
  const [value, setValue] = useState(tabs[0].value);
  const active = tabs.find((tab) => tab.value === value) ?? tabs[0];

  return (
    <div>
      <div className="mb-4">
        <Tabs items={tabs} value={active.value} onChange={setValue} />
      </div>
      <Fragment key={active.value}>{children(active)}</Fragment>
    </div>
  );
}
