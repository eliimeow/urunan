import Link from "next/link";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";
import { PagedList } from "@/components/common/PagedList";
import { PanelCard } from "@/components/common/PanelCard";
import { useFilteredList } from "@/hooks/useFilteredList";
import type { ListFilters } from "@/lib/filtered-list";
import { myDonations } from "../api";
import { DonationRow } from "./DonationRow";

const TABS: ListTab[] = [
  { value: "all", label: "Semua", statuses: "", empty: "Anda belum memiliki riwayat donasi." },
  { value: "paid", label: "Berhasil", statuses: "paid", empty: "Belum ada donasi yang berhasil." },
  { value: "pending", label: "Menunggu", statuses: "pending", empty: "Tidak ada donasi yang menunggu pembayaran." },
  {
    value: "unpaid",
    label: "Tidak Berhasil",
    statuses: "failed,expired,cancelled,refunded",
    empty: "Tidak ada donasi yang gagal atau dibatalkan.",
  },
];

export function DonationHistory() {
  return (
    <PanelCard title="Riwayat Donasi Saya" className="mt-6">
      <ListTabs tabs={TABS} searchable="kampanye, order ID, pesan" exportCsv={myDonations.exportCsv}>
        {(view) => <DonationRows {...view} />}
      </ListTabs>
    </PanelCard>
  );
}

function DonationRows({ filters, empty }: { filters: ListFilters; empty: string }) {
  const list = useFilteredList(myDonations, filters);

  return (
    <PagedList
      list={list}
      emptyText={
        <>
          {empty}{" "}
          <Link href="/" className="text-link">
            Jelajahi kampanye
          </Link>
        </>
      }
      renderItem={(donation) => <DonationRow key={donation.id} donation={donation} onChanged={list.reload} />}
    />
  );
}
