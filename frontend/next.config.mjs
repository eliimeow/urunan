/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image Docker cukup membawa server.js dan dependency yang benar-benar dipakai
  output: "standalone",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
