import { Bolt, CornerArcs, Dots, Flower, Spiral } from "@/components/common/Decor";

/**
 * Hiasan latar halaman, di belakang konten. Induknya harus `relative isolate`, dengan ruang bawah `pb-32`
 * agar hiasan pojok tidak tertutup. Bentuknya sengaja tidak dipakai di kepala halaman dan footer.
 * Bentuk di sisi kiri dan kanan hanya tampil bila tepinya cukup lebar.
 */
export function PageBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-clip">
      <Dots className="absolute inset-0 opacity-10" />
      <Flower className="absolute top-1/2 -left-10 hidden size-28 text-highlight min-[1400px]:block" />
      <Bolt className="absolute top-1/3 right-3 hidden size-14 rotate-12 text-warning min-[1400px]:block" />
      <Spiral className="absolute bottom-8 left-6 size-16 text-info lg:left-10 lg:size-20" />
      <CornerArcs className="absolute right-0 bottom-0 size-28 lg:size-40" />
    </div>
  );
}
