import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The homepage is a prerendered static shell; data loaders opt in with "use cache".
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Every `quality` used by a component must be listed here (Next 16 coerces the rest).
    qualities: [60, 75],
    // The widest masters are 2400px: the lead and the long read on high-density desktop screens.
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 2400],
    imageSizes: [96, 128, 256, 384, 512],
  },
};

export default nextConfig;
