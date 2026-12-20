import type { User } from "@/types";

/** Nama peran di antarmuka; urutannya dipakai di pilihan formulir dan filter admin. */
export const ROLE_LABELS: Record<User["role"], string> = {
  donor: "Donatur",
  student: "Mahasiswa",
  admin: "Admin",
};
