import { Starburst } from "@/components/common/Decor";
import { TierBadge } from "@/components/common/TierBadge";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { Tier, User } from "@/types";

const ROLE_LABELS: Record<User["role"], string> = { donor: "Donatur", student: "Mahasiswa", admin: "Admin" };

interface MemberCardProps {
  user: User;
  /** Nama dan foto dari form, termasuk yang belum disimpan. */
  name: string;
  avatar: string | null;
  /** Tidak tampil selama belum dimuat. */
  tier?: Tier;
  unsaved: boolean;
}

/** Kartu anggota yang tergantung di kepala halaman profil. Di layar kecil kartunya di bawah judul, jadi tanpa tali dan jatuhnya pendek. */
export function MemberCard({ user, name, avatar, tier, unsaved }: MemberCardProps) {
  return (
    <div className="mx-auto w-full max-w-72 origin-top card-drop [--card-fall:-2rem] lg:[--card-fall:-110%]">
      <div aria-hidden="true" className="pointer-events-none mx-auto hidden h-20 w-5 border-x-2 border-border bg-danger lg:block" />
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 mx-auto -mb-3 h-6 w-12 rounded-base border-2 border-border bg-silver"
      />
      <section aria-label="Kartu anggota" className="rounded-base border-4 border-border bg-secondary-background shadow-shadow">
        <p className="border-b-4 border-border bg-info px-4 pt-5 pb-2 text-center text-sm font-heading">Kartu Anggota Urunan</p>

        <div className="flex flex-col items-center px-4 pt-6 pb-5 text-center">
          <div className="relative isolate">
            <Starburst className="absolute -inset-5 -z-10 decor-spin text-warning" />
            <UserAvatar name={name || user.name} src={avatar} className="size-28" />
          </div>
          <p className="mt-7 line-clamp-2 max-w-full text-2xl leading-tight font-heading wrap-anywhere">{name.trim() || user.name}</p>
          <p className="mt-1 max-w-full text-sm wrap-anywhere">{user.email}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge className="bg-warning text-sm font-heading">{ROLE_LABELS[user.role]}</Badge>
            {tier && <TierBadge tier={tier} />}
          </div>
        </div>

        <p aria-live="polite" className="border-t-2 border-dashed border-border px-4 py-3 text-center text-xs">
          {unsaved ? "Pratinjau, belum disimpan" : `Bergabung sejak ${formatDate(user.created_at)}`}
        </p>
      </section>
    </div>
  );
}
