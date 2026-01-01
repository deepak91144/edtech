import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  // Allow connections from any host (for mobile access)
  experimental: {
    serverActions: {
      allowedOrigins: ["*"],
    },
  },
  /* config options here */
};

export default nextConfig;
