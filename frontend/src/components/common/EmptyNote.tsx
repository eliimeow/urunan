import type { ReactNode } from "react";
import { STEP_ART } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";

/** Keterangan daftar kosong dengan gambar kaca pembesar. */
export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <Reveal className="group flex flex-col items-center gap-4 px-4 py-8 text-center">
      {STEP_ART.search}
      <div>{children}</div>
    </Reveal>
  );
}
