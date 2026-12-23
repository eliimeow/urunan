/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image Docker cukup membawa server.js dan dependency yang benar-benar dipakai
  output: "standalone",
  // Tanpa ini, package-lock.json di folder atasnya membuat Next salah menebak akar proyek
  outputFileTracingRoot: import.meta.dirname,
  // Font gambar pratinjau tautan dibaca dari disk, jadi tidak ikut terbawa ke image Docker dengan sendirinya
  outputFileTracingIncludes: { "/campaigns/*/opengraph-image": ["./src/app/fonts/*.ttf"] },
  images: {
    unoptimized: true,
  },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // Situs lain tidak boleh membungkus halaman ini untuk mengelabui klik pengguna, misalnya di halaman donasi
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
};

export default nextConfig;
