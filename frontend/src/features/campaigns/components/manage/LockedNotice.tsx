import { ChainedLock } from "@/components/common/illustrations";
import { Reveal } from "@/components/common/Reveal";

/** Pengganti formulir di tab Kelola selama kampanye disuspend. */
export function LockedNotice() {
  return (
    <Reveal
      from="scale"
      className="grid items-center overflow-clip rounded-base border-2 border-border bg-secondary-background shadow-shadow sm:grid-cols-[18rem_1fr]"
    >
      <div className="flex justify-center self-stretch overflow-clip border-b-2 border-border bg-accent px-6 py-5 sm:border-r-2 sm:border-b-0">
        <ChainedLock className="w-full max-w-60" />
      </div>
      <div className="space-y-2 p-6">
        <h2 className="text-xl">Kelola sedang dikunci</h2>
        <p className="text-sm">
          Selama kampanye disuspend, catatan, foto, dan bukti hanya bisa dilihat. Semuanya terbuka lagi setelah suspend dicabut.
        </p>
      </div>
    </Reveal>
  );
}
