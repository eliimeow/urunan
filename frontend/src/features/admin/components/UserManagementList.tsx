import { Plus, Search } from "lucide-react";
import { useCallback, useState } from "react";
import { confirmAction } from "@/components/common/ConfirmDialog";
import { PagedList } from "@/components/common/PagedList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePagedList } from "@/hooks/usePagedList";
import { tagLabel } from "@/lib/suspension";
import type { AdminUser } from "@/types";
import { deleteUser, getUsers, suspendUser, unsuspendUser, type UserFilters } from "../api";
import type { PerformAction } from "../useAdminActions";
import { ActionButton, AdminRow } from "./AdminRow";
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
  const [formUser, setFormUser] = useState<AdminUser | null | undefined>(undefined);
  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [version, setVersion] = useState(0);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            aria-label="Cari pengguna"
            className="pl-9"
          />
        </div>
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
        <Button onClick={() => setFormUser(null)}>
          <Plus /> Tambah
        </Button>
      </div>

      <UserRows
        key={`${query}|${role}|${status}|${version}`}
        filters={{ q: query, role, status }}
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
  const { q, role, status } = filters;
  const fetchPage = useCallback((page: number) => getUsers({ q, role, status }, page), [q, role, status]);
  const list = usePagedList(fetchPage);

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
    <PagedList
      list={list}
      emptyText="Tidak ada pengguna yang cocok."
      renderItem={(user) => {
        const isSelf = user.id === currentUserId;
        const hasActivity = user.campaigns_count + user.donations_count > 0;

        return (
          <AdminRow
            key={user.id}
            title={`${user.name}${isSelf ? " (Anda)" : ""}`}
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
          </AdminRow>
        );
      }}
    />
  );
}
