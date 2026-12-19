"use client";

import { ALERT_TONES } from "@/components/common/Alert";
import { ManagedLink } from "@/components/common/ManagedLink";
import { useLoad } from "@/hooks/useLoad";
import { cn } from "@/lib/utils";
import { getPublicAnnouncement } from "../api";

/** Pita pengumuman di atas navbar semua halaman. Tidak tampil bila nonaktif atau gagal dimuat. */
export function AnnouncementBar() {
  const { data: announcement } = useLoad(getPublicAnnouncement);
  if (!announcement) return null;

  const { className, icon: Icon } = ALERT_TONES[announcement.tone];

  return (
    <aside aria-label="Pengumuman" className={cn("border-b-4 border-border text-sm", className)}>
      <div className="mx-auto flex max-w-6xl items-start justify-center gap-2 px-4 py-2.5">
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p className="min-w-0 break-words">
          {announcement.message}{" "}
          {announcement.link_label && announcement.href && (
            <ManagedLink
              label={announcement.link_label}
              target={announcement.target}
              href={announcement.href}
              className="font-heading underline decoration-2 underline-offset-4"
            />
          )}
        </p>
      </div>
    </aside>
  );
}
