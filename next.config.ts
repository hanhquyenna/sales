import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Natural URLs people type or bookmark land on the real pages instead of
  // the marketing 404 (AUD-242 / AUD-246, live gate 1 Dec 2026).
  async redirects() {
    return [
      { source: "/app/meetings", destination: "/app/orders", permanent: false },
      { source: "/app/billing", destination: "/app/settings/billing", permanent: false },
      { source: "/app/find", destination: "/app/find/companies", permanent: false },
    ];
  },
  // Self-hosted container build (k3s/GHCR): emit a standalone server bundle
  // (.next/standalone/server.js) so the runner image needs no full install.
  // Vercel ignores this setting; local `next dev`/`next start` are unaffected.
  output: "standalone",
  images: {
    remotePatterns: [],
    // Serve >=2x display variants site-wide (AUD-004/005/029/031/045/046-049/051):
    // include large device sizes so wide plates are never downscaled below native.
    deviceSizes: [420, 640, 750, 828, 1080, 1200, 1600, 1920, 2048, 2560, 2880, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 512, 640, 768, 1024],
  },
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
