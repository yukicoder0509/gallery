import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the dev server to be reached from other devices on the local
  // network (e.g. testing on a phone) — otherwise Next.js blocks
  // cross-origin requests for JS/HMR assets and the page never hydrates.
  // Wildcard covers the whole /24 since the LAN IP can change (DHCP).
  allowedDevOrigins: ["192.168.0.*"],
  experimental: {
    serverActions: {
      // PRD: no hard file-size cap in v1, only MIME type is validated —
      // raise Server Actions' default 1MB body limit accordingly.
      bodySizeLimit: "1000mb",
    },
  },
};

export default nextConfig;
