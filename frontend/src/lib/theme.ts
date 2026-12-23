export type Theme = "light" | "dark";

const THEME_KEY = "urunan_theme";

/**
 * Dijalankan di <head> sebelum halaman digambar, supaya mode gelap tidak didahului kilatan putih.
 * Sebelum pengguna memilih, modenya mengikuti pengaturan perangkat.
 */
export const THEME_SCRIPT = `(() => {
  let theme = null;
  try { theme = localStorage.getItem("${THEME_KEY}"); } catch {}
  if (theme !== "light" && theme !== "dark") theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
})()`;

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const SPREAD_MS = 900;
const SPREAD_FRAMES = 30;
const SPREAD_POINTS = 120;

/**
 * Bentuk tumpahan minyak saat `progress` 0 sampai 1. Tepinya bergelombang lewat tiga gelombang yang
 * bergeser dengan kecepatan berbeda. Jumlah titiknya selalu sama supaya browser bisa menghaluskan antarbentuk.
 */
function oilShape(x: number, y: number, reach: number, progress: number): string {
  const points = Array.from({ length: SPREAD_POINTS }, (_, i) => {
    const angle = (2 * Math.PI * i) / SPREAD_POINTS;
    const wave =
      0.06 * Math.sin(3 * angle + 4 * progress) +
      0.04 * Math.sin(5 * angle - 6 * progress) +
      0.025 * Math.sin(9 * angle + 8 * progress);
    // Dibagi 0.875 (1 dikurangi jumlah gelombang) supaya lekukan terdalam pun mencapai sudut layar
    const radius = (reach * progress * (1 + wave)) / 0.875;
    return `${(x + radius * Math.cos(angle)).toFixed(1)}px ${(y + radius * Math.sin(angle)).toFixed(1)}px`;
  });
  return `polygon(${points.join(",")})`;
}

/** Mode baru menyebar dari tengah `origin`; browser lama dan reduced motion langsung berganti. */
export function setTheme(theme: Theme, origin: Element): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Penyimpanan diblokir browser: mode tetap berganti, hanya tidak diingat
  }

  const root = document.documentElement;
  const apply = () => {
    root.dataset.themeSwitching = "";
    root.dataset.theme = theme;
    // Membaca warna memaksa browser menerapkan mode baru sebelum transisinya dinyalakan lagi
    void getComputedStyle(document.body).color;
    delete root.dataset.themeSwitching;
  };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  const { left, top, width, height } = origin.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const clipPath = Array.from({ length: SPREAD_FRAMES + 1 }, (_, i) => oilShape(x, y, reach, i / SPREAD_FRAMES));

  document
    .startViewTransition(apply)
    .ready.then(() => {
      root.animate(
        { clipPath },
        { duration: SPREAD_MS, easing: "cubic-bezier(0.6, 0, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    })
    // Dibatalkan browser, misalnya tombol ditekan lagi: modenya tetap berganti
    .catch(() => {});
}
