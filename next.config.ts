import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Two flashcard photos of MAX_IMAGE_BYTES (5 MB) and the form fields. The
    // proxy has its own limit and would silently cut longer requests.
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
  },
  // Loaded at runtime by src/lib/images/decode-heic.ts.
  outputFileTracingIncludes: {
    "/sets/[[]id[]]/edit": [
      "./src/lib/images/heic-worker.mjs",
      "./node_modules/heic-decode/**/*",
      "./node_modules/libheif-js/**/*",
    ],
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
