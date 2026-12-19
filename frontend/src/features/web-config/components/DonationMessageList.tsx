import { Info as InfoIcon, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { ActionButton, DataRow } from "@/components/common/DataRow";
import { DetailDialog, Info, InfoGrid, Section, TextBlock } from "@/components/common/DetailDialog";
import { ListTabs, type ListTab } from "@/components/common/ListTabs";
import { PagedList } from "@/components/common/PagedList";
import { useFilteredList } from "@/hooks/useFilteredList";
import type { ListFilters } from "@/lib/filtered-list";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { runAction } from "@/lib/run-action";
import type { DonationMessage } from "@/types";
import { messageQueue, setMessageHidden } from "../api";

const TABS: ListTab[] = [
  { value: "visible", label: "Tampil", statuses: "visible", empty: "Belum ada pesan donasi yang tampil." },
  { value: "hidden", label: "Disembunyikan", statuses: "hidden", empty: "Tidak ada pesan yang disembunyikan." },
];

const donorName = (item: DonationMessage) => `${item.user?.name ?? "Akun dihapus"}${item.is_anonymous || item.user?.hide_name ? " (anonim di publik)" : ""}`;
const statusOf = (item: DonationMessage) => (item.message_hidden_at ? "inactive" : "active");

/** Moderasi pesan donatur: yang disembunyikan hilang dari beranda dan halaman kampanye, donasinya tetap tercatat. */
export function DonationMessageList() {
  return (
    <ListTabs tabs={TABS} searchable="pesan, donatur, kampanye" exportCsv={messageQueue.exportCsv}>
      {(view) => <MessageRows {...view} />}
    </ListTabs>
  );
}

function MessageRows({ filters, empty }: { filters: ListFilters; empty: string }) {
  const list = useFilteredList(messageQueue, filters);
  const [detail, setDetail] = useState<DonationMessage | null>(null);

  async function toggle(item: DonationMessage) {
    const saved = await runAction(() => setMessageHidden(item.id, !item.message_hidden_at), "Gagal mengubah pesan.");
    if (saved) await list.reload();
  }

  return (
    <>
      <PagedList
        list={list}
        emptyText={empty}
        renderItem={(item) => (
          <DataRow
            key={item.id}
            title={<>&ldquo;{item.message}&rdquo;</>}
            meta={`${donorName(item)} • ${formatRupiah(item.amount)} • ${item.campaign?.title ?? "Kampanye dihapus"}`}
            status={statusOf(item)}
            onOpen={() => setDetail(item)}
          >
            {item.message_hidden_at ? (
              <ActionButton tone="success" hint="Tampilkan lagi di halaman publik" onClick={() => toggle(item)}>
                Tampilkan
              </ActionButton>
            ) : (
              <ActionButton tone="warning" hint="Sembunyikan dari publik tanpa mengubah donasinya" onClick={() => toggle(item)}>
                Sembunyikan
              </ActionButton>
            )}
          </DataRow>
        )}
      />

      {detail && (
        <DetailDialog
          title="Pesan Donasi"
          description={`Donasi #${detail.id}`}
          icon={MessageSquareText}
          tone="bg-highlight"
          status={statusOf(detail)}
          onClose={() => setDetail(null)}
        >
          <Section title="Isi pesan" icon={MessageSquareText} tone="bg-warning">
            <TextBlock>{detail.message}</TextBlock>
          </Section>
          <Section title="Informasi" icon={InfoIcon}>
            <InfoGrid>
              <Info label="Donatur">{donorName(detail)}</Info>
              <Info label="Email">{detail.user?.email ?? "-"}</Info>
              <Info label="Nominal">{formatRupiah(detail.amount)}</Info>
              <Info label="Dibayar">{formatDateTime(detail.paid_at)}</Info>
              <Info label="Kampanye" wide>
                {detail.campaign?.title ?? "-"}
              </Info>
              {detail.message_hidden_at && <Info label="Disembunyikan">{formatDateTime(detail.message_hidden_at)}</Info>}
            </InfoGrid>
          </Section>
        </DetailDialog>
      )}
    </>
  );
}
