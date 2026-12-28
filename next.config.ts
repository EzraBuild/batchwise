import type { NextConfig } from "next";

// Set by the GitHub Pages workflow ("/batchwise"); empty when running locally.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // A fully static site: `next build` writes every page to out/, which
  // GitHub Pages serves as plain files. No server code runs in production.
  output: "export",
  basePath: basePath || undefined,
  // Lets you open the dev server from another device on your network.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  // GitHub Pages can't resize images, so logos load straight from YC's CDN.
  images: { unoptimized: true },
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
