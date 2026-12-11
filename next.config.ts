import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Mengizinkan akses development dari Android */
  allowedDevOrigins: ["192.168.100.245"],

  /* KONFIGURASI LAMA TETAP DIPERTAHANKAN */
  experimental: {
    agentFeedback: true,
  },

  cacheComponents: true,
  partialPrefetching: true,

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;