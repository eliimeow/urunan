/*
 * Mengubah elemen halaman menjadi PNG: elemennya disalin ke dalam SVG (`foreignObject`) beserta CSS dan
 * font halaman, lalu digambar ke canvas. Yang tergambar hanya elemen itu, bukan tangkapan layar.
 */

interface PngOptions {
  /** Ukuran latar dalam piksel CSS; elemennya diletakkan di tengah. */
  width: number;
  height: number;
  /** Piksel gambar per piksel CSS. */
  scale: number;
  frameClassName: string;
}

const FONT_URL = /url\((["']?)(.*?)\1\)/g;

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Gambar SVG tidak boleh memuat berkas luar, jadi font-nya harus ikut tertulis di dalam CSS. */
async function embedFont(rule: CSSFontFaceRule, baseUrl: string): Promise<string> {
  let css = rule.cssText;
  for (const [match, , source] of Array.from(css.matchAll(FONT_URL))) {
    const res = await fetch(new URL(source, baseUrl));
    if (!res.ok) throw new Error("Font kartu gagal dimuat. Silakan coba lagi.");
    css = css.replace(match, `url("${await toDataUrl(await res.blob())}")`);
  }
  return css;
}

async function pageCss(): Promise<string> {
  const rules = Array.from(document.styleSheets).flatMap((sheet) => {
    try {
      return Array.from(sheet.cssRules, (rule) => ({ rule, baseUrl: sheet.href ?? document.baseURI }));
    } catch {
      // Stylesheet dari domain lain, misalnya milik Midtrans, tidak bisa dibaca dan tidak dipakai kartu
      return [];
    }
  });
  const css = await Promise.all(
    rules.map(({ rule, baseUrl }) => (rule instanceof CSSFontFaceRule ? embedFont(rule, baseUrl) : rule.cssText))
  );
  // Tanpa animasi, supaya semua elemen tergambar dalam keadaan akhirnya
  return `${css.join("\n")}\n*, *::before, *::after { animation: none !important; transition: none !important; }`;
}

export async function nodeToPng(node: HTMLElement, { width, height, scale, frameClassName }: PngOptions): Promise<Blob> {
  // Elemen body supaya gaya dasar teks dari globals.css ikut berlaku
  const frame = document.createElement("body");
  frame.className = `flex items-center justify-center ${frameClassName}`;
  // Diperbesar dengan zoom, bukan viewBox: di Safari, elemen berposisi di dalam SVG mengabaikan skala viewBox
  frame.style.cssText = `margin: 0; width: ${width}px; height: ${height}px; min-height: 0; zoom: ${scale};`;
  frame.append(node.cloneNode(true));

  // Kelas pada <html> berisi nama font dari next/font; di dalam gambar, elemen akarnya adalah <svg>
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="${document.documentElement.className}" width="${width * scale}" height="${height * scale}"><style><![CDATA[${await pageCss()}]]></style><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(frame)}</foreignObject></svg>`;

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Browser ini tidak bisa membuat gambar.");
  // Safari kadang menyelesaikan `decode` sebelum font di dalam SVG siap; gambar kedua menimpa yang pertama
  context.drawImage(image, 0, 0);
  await new Promise((resolve) => setTimeout(resolve, 100));
  context.drawImage(image, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Gambar kartu gagal dibuat."))), "image/png");
  });
}
