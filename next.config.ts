import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
