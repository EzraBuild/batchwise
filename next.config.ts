import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Lets you open the dev server from another device on your network.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  // The dataset is read with fs at runtime for on-demand company pages,
  // so make sure it ships with every server function.
  outputFileTracingIncludes: {
    "/**": ["./src/data/companies.json", "./src/assets/fonts/*.ttf"],
  },
  // The explorer moved to the homepage; keep old links (and their filters) working.
  async redirects() {
    return [{ source: "/companies", destination: "/", permanent: true }];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "bookface-images.s3.amazonaws.com" }],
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
