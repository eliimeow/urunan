import { Activity, IdCard, Plus, UserRound } from "lucide-react";
import { useCallback, useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { FilterSelect } from "@/components/common/FilterSelect";
import { PagedList } from "@/components/common/PagedList";
import { TierBadge } from "@/components/common/TierBadge";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { getTierOptions } from "@/features/donations/api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useFilterOptions } from "@/hooks/useFilterOptions";
import { usePagedList } from "@/hooks/usePagedList";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { tagLabel } from "@/lib/suspension";
import type { AdminUser } from "@/types";
import { deleteUser, exportUsers, getUsers, suspendUser, unsuspendUser, type UserFilters } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, DataRow } from "@/components/common/DataRow";
import { DetailDialog, Info, InfoGrid, Section, SuspensionAlert } from "@/components/common/DetailDialog";
import { ExportButton } from "@/components/common/ExportButton";
import { SearchInput } from "@/components/common/SearchInput";
import { SuspendDialog } from "./SuspendDialog";
import { ROLE_LABELS, UserFormDialog } from "./UserFormDialog";

interface UserManagementListProps {
  perform: PerformAction;
  currentUserId: number;
}

/** Pencarian dan filter; daftarnya dibuat ulang (kembali ke halaman 1) setiap filter berganti. */
export function UserManagementList({ perform, currentUserId }: UserManagementListProps) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const [role, setRole] = useState<UserFilters["role"]>("");
  const [status, setStatus] = useState<UserFilters["status"]>("");
  const [tier, setTier] = useState("");
  const tierOptions = useFilterOptions(getTierOptions);
  const [formUser, setFormUser] = useState<AdminUser | null | undefined>(undefined);
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [version, setVersion] = useState(0);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchInput label="Cari pengguna" placeholder="Cari nama atau email..." value={search} onChange={setSearch} />
        <NativeSelect value={role} onChange={(e) => setRole(e.target.value as UserFilters["role"])} aria-label="Filter peran">
          <NativeSelectOption value="">Semua peran</NativeSelectOption>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect value={status} onChange={(e) => setStatus(e.target.value as UserFilters["status"])} aria-label="Filter status">
          <NativeSelectOption value="">Semua status</NativeSelectOption>
          <NativeSelectOption value="active">Aktif</NativeSelectOption>
          <NativeSelectOption value="inactive">Disuspend</NativeSelectOption>
        </NativeSelect>
        <FilterSelect label="Filter tier" allLabel="Semua tier" options={tierOptions} value={tier} onChange={setTier} />
        <ExportButton onExport={() => exportUsers({ q: query, role, status, tier })} />
        <Button onClick={() => setFormUser(null)}>
          <Plus /> Tambah
        </Button>
      </div>

      <UserRows
        key={`${query}|${role}|${status}|${tier}|${version}`}
        filters={{ q: query, role, status, tier }}
        perform={perform}
        currentUserId={currentUserId}
        onEdit={setFormUser}
        onSuspend={setSuspendTarget}
      />

      {suspendTarget && (
        <SuspendDialog
          key={suspendTarget.id}
          name={suspendTarget.name}
          description="Pengguna langsung keluar dari semua sesi. Saat mencoba masuk, ia akan melihat tag, pesan Anda, dan nama Anda sebagai admin."
          recipient="pengguna"
          allowPermanent
          suspend={(input) => suspendUser(suspendTarget.id, input)}
          onClose={() => setSuspendTarget(null)}
          onSuspended={() => {
            setSuspendTarget(null);
            setVersion((v) => v + 1);
          }}
        />
      )}

      {formUser !== undefined && (
        <UserFormDialog
          key={formUser?.id ?? "new"}
          user={formUser}
          currentUserId={currentUserId}
          onClose={() => setFormUser(undefined)}
          onSaved={() => {
            setFormUser(undefined);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

interface UserRowsProps {
  filters: UserFilters;
  perform: PerformAction;
  currentUserId: number;
  onEdit: (user: AdminUser) => void;
  onSuspend: (user: AdminUser) => void;
}

function UserRows({ filters, perform, currentUserId, onEdit, onSuspend }: UserRowsProps) {
  const { q, role, status, tier } = filters;
  const fetchPage = useCallback((page: number) => getUsers({ q, role, status, tier }, page), [q, role, status, tier]);
  const list = usePagedList(fetchPage);
  const [detail, setDetail] = useState<AdminUser | null>(null);

  async function unsuspend(user: AdminUser) {
    const confirmed = await confirmAction({
      title: `Cabut suspend ${user.name}?`,
      description: "Pengguna dapat masuk kembali. Banding yang masih menunggu akan dianggap disetujui.",
      confirmLabel: "Cabut Suspend",
    });
    if (confirmed === null) return;

    const succeeded = await perform(() => unsuspendUser(user.id), `Suspend ${user.name} dicabut.`);
    if (succeeded) await list.reload();
  }

  async function remove(user: AdminUser) {
    const confirmed = await confirmAction({
      title: `Hapus ${user.name}?`,
      description: "Akun akan dihapus dan tidak bisa masuk lagi. Email-nya tetap tercatat sehingga tidak bisa dipakai mendaftar ulang.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (confirmed === null) return;

    const succeeded = await perform(() => deleteUser(user.id), `${user.name} dihapus.`);
    if (succeeded) await list.reload();
  }

  return (
    <>
      <PagedList
        list={list}
        emptyText="Tidak ada pengguna yang cocok."
        renderItem={(user) => {
          const isSelf = user.id === currentUserId;
          const hasActivity = user.campaigns_count + user.donations_count > 0;

          return (
            <DataRow
              key={user.id}
              title={
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 break-words">
                    {user.name}
                    {isSelf && " (Anda)"}
                  </span>
                  <TierBadge tier={user.tier} size="sm" />
                </span>
              }
              meta={
                <>
                  {user.email} • {ROLE_LABELS[user.role]} • {user.campaigns_count} kampanye • {user.donations_count} donasi
                  {user.active_suspension && (
                    <span className="mt-1 block">
                      <strong>
                        {tagLabel(user.active_suspension.tag)}
                        {user.active_suspension.is_permanent && " (permanen)"}
                      </strong>
                      : {user.active_suspension.reason}
                      {user.active_suspension.admin && ` — oleh ${user.active_suspension.admin.name}`}
                    </span>
                  )}
                </>
              }
              status={user.is_active ? "active" : "suspended"}
              onOpen={() => setDetail(user)}
            >
              <ActionButton tone="neutral" hint="Ubah data, peran, atau password" onClick={async () => onEdit(user)}>
                Edit
              </ActionButton>
              {!isSelf && user.is_active && (
                <ActionButton tone="warning" hint="Cabut akses masuk dan kirim pesan alasan ke pengguna" onClick={async () => onSuspend(user)}>
                  Suspend
                </ActionButton>
              )}
              {!isSelf && !user.is_active && (
                <ActionButton tone="success" hint="Izinkan pengguna masuk kembali" onClick={() => unsuspend(user)}>
                  Cabut Suspend
                </ActionButton>
              )}
              {!isSelf && !hasActivity && (
                <ActionButton tone="danger" hint="Hapus akun ini" onClick={() => remove(user)}>
                  Hapus
                </ActionButton>
              )}
            </DataRow>
          );
        }}
      />

      {detail && (
        <DetailDialog
          title={detail.name}
          description={`Detail pengguna #${detail.id}`}
          icon={UserRound}
          tone="bg-accent"
          status={detail.is_active ? "active" : "suspended"}
          onClose={() => setDetail(null)}
        >
          {detail.active_suspension && <SuspensionAlert suspension={detail.active_suspension} />}
          <Section title="Profil" icon={IdCard} tone="bg-warning">
            <InfoGrid>
              <Info label="Email">{detail.email}</Info>
              <Info label="Nomor HP">{detail.phone || "-"}</Info>
              <Info label="Peran">{ROLE_LABELS[detail.role]}</Info>
              <Info label="Terdaftar">{formatDateTime(detail.created_at)}</Info>
            </InfoGrid>
          </Section>
          <Section title="Aktivitas" icon={Activity}>
            <InfoGrid>
              <Info label="Kampanye">{detail.campaigns_count} kampanye</Info>
              <Info label="Donasi">{detail.donations_count} donasi</Info>
              <Info label="Tier">
                <TierBadge tier={detail.tier} />
              </Info>
              <Info label="Total donasi berhasil">{formatRupiah(detail.total_donated)}</Info>
            </InfoGrid>
          </Section>
        </DetailDialog>
      )}
    </>
  );
}
