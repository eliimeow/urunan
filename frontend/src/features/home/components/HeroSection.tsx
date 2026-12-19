import { BadgeCheck, ChevronLeft, ChevronRight, FileSearch, LockKeyhole, Pause, Play } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { Blob } from "@/components/common/Decor";
import { HeroSkeleton } from "@/components/common/skeletons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HeroData, HeroSettings, HeroSlide } from "@/types";
import { useCarousel } from "../useCarousel";
import { HeroSlideContent } from "./HeroSlideContent";

const TRUST_POINTS = [
  { icon: BadgeCheck, label: "Mahasiswa terverifikasi KTM" },
  { icon: FileSearch, label: "Kampanye ditinjau admin" },
  { icon: LockKeyhole, label: "Pembayaran lewat Midtrans" },
];

/** Pengganti saat tidak ada slide yang tampil atau datanya gagal dimuat, agar halaman tidak kosong. */
const FALLBACK_SLIDE: HeroSlide = {
  id: 0,
  label: "Gotong Royong Mahasiswa Indonesia",
  headline: "Bantu Mahasiswa Bertahan & Terus Kuliah",
  headline_highlight: "Terus Kuliah",
  description:
    "Uang makan yang habis, biaya berobat, sampai UKT yang belum lunas. Pilih mahasiswa yang ingin Anda bantu.",
  image: null,
  illustration: "friends",
  campaign_id: null,
  card_title: null,
  card_info: null,
  ctas: [
    { placement: "content", label: "Mulai Berdonasi", target: "internal", href: "#kampanye" },
    { placement: "content", label: "Galang Dana", target: "internal", href: "/dashboard" },
  ],
  is_active: true,
  campaign: null,
};

/** Jarak geser minimal (px) agar sentuhan dianggap berpindah slide. */
const SWIPE_DISTANCE = 48;

/** Hero landing page: seluruhnya satu carousel yang isinya diatur admin di Konfigurasi Web. */
export function HeroSection({ hero, loading }: { hero?: HeroData; loading: boolean }) {
  return (
    // overflow-clip, bukan hidden: hidden menjadi wadah gulir dan mematikan decor-parallax
    <div className="relative overflow-clip border-b-4 border-border bg-main bg-grid">
      <div className="absolute -bottom-24 -left-40 hidden decor-parallax min-[1400px]:block">
        <Blob className="size-72 text-accent" />
      </div>
      {loading ? (
        <HeroSkeleton />
      ) : (
        <HeroCarousel slides={hero?.slides.length ? hero.slides : [FALLBACK_SLIDE]} settings={hero?.settings} />
      )}
    </div>
  );
}

function HeroCarousel({ slides, settings }: { slides: HeroSlide[]; settings?: HeroSettings }) {
  const { index, leaving, direction, turn, next, previous, settle } = useCarousel(slides.length);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const hasControls = slides.length > 1;
  const autoplay = hasControls && Boolean(settings?.autoplay);
  const running = autoplay && playing && !hovered && !focused;

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    // Tautan yang sedang difokus ikut bergeser keluar, jadi fokus dipindah ke carouselnya
    if (!(e.target as HTMLElement).closest("[data-hero-controls]")) sectionRef.current?.focus();
    if (e.key === "ArrowRight") next();
    else previous();
  }

  function handleTouchEnd(e: TouchEvent) {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) next();
    else previous();
  }

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Sorotan Urunan"
      tabIndex={-1}
      // pan-y: geser mendatar dipakai untuk slide, bukan gestur "kembali" milik browser
      className="relative touch-pan-y touch-pinch-zoom outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset"
      // Pointer, bukan mouse: ketukan di layar sentuh juga memicu mouseenter dan menghentikan autoplay terus
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onKeyDown={hasControls ? handleKeyDown : undefined}
      onTouchStart={(e) => {
        touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={hasControls ? handleTouchEnd : undefined}
    >
      {/* Semua slide menempati sel yang sama, jadi tinggi hero mengikuti slide tertinggi dan tidak melompat */}
      <div className="grid" aria-live={running ? "off" : "polite"}>
        {slides.map((slide, i) => {
          const entering = i === index;
          const exiting = i === leaving;

          return (
            <div
              // Slide yang keluar mempertahankan key-nya, jadi isinya bergeser utuh tanpa dibuat ulang
              key={entering ? `${slide.id}-${turn}` : exiting ? `${slide.id}-${turn - 1}` : slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} dari ${slides.length}`}
              aria-hidden={!entering}
              onAnimationEnd={exiting ? (e) => e.target === e.currentTarget && settle() : undefined}
              className={cn(
                "col-start-1 row-start-1 min-w-0 transition-none duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none",
                entering && leaving !== null && "animate-in",
                entering && leaving !== null && (direction === 1 ? "slide-in-from-right-full" : "slide-in-from-left-full"),
                exiting && "animate-out fill-mode-forwards motion-reduce:invisible",
                exiting && (direction === 1 ? "slide-out-to-left-full" : "slide-out-to-right-full"),
                !entering && !exiting && "invisible"
              )}
            >
              <HeroSlideContent slide={slide} />
            </div>
          );
        })}
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-8 lg:flex-row-reverse lg:items-center lg:justify-between">
        {hasControls && (
          <div data-hero-controls className="flex items-center gap-3">
            <Button variant="neutral" size="icon-lg" aria-label="Slide sebelumnya" onClick={previous}>
              <ChevronLeft />
            </Button>
            <Button variant="neutral" size="icon-lg" aria-label="Slide berikutnya" onClick={next}>
              <ChevronRight />
            </Button>
            <p className="ml-1 font-heading whitespace-nowrap tabular-nums">
              <span aria-hidden="true">
                {pad(index + 1)} / {pad(slides.length)}
              </span>
              <span className="sr-only">
                Slide {index + 1} dari {slides.length}
              </span>
            </p>
            {/* Autoplay tidak tersedia saat pengguna meminta gerakan dikurangi: garis waktunya tidak berjalan */}
            {autoplay && (
              <>
                <div
                  aria-hidden="true"
                  className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-border bg-secondary-background motion-reduce:hidden lg:w-36 lg:flex-none"
                >
                  {/* Garis ini sekaligus penghitung waktunya, jadi tampilan dan pergantian slide selalu cocok */}
                  <div
                    key={turn}
                    onAnimationEnd={next}
                    style={{
                      animationDuration: `${settings?.interval_seconds}s`,
                      animationPlayState: running ? "running" : "paused",
                    }}
                    className="h-full origin-left bg-foreground motion-safe:animate-[alert-progress_linear_reverse_both]"
                  />
                </div>
                <Button
                  variant="neutral"
                  size="icon-lg"
                  className="motion-reduce:hidden"
                  aria-label={playing ? "Jeda pergantian otomatis" : "Putar pergantian otomatis"}
                  onClick={() => setPlaying(!playing)}
                >
                  {playing ? <Pause /> : <Play />}
                </Button>
              </>
            )}
          </div>
        )}
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm lg:mr-auto">
          {TRUST_POINTS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-1.5">
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const pad = (value: number) => String(value).padStart(2, "0");
