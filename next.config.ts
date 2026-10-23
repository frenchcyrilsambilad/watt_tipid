import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // AI requests (bill reading, Gorlock) can take longer than the 30-second default
    proxyTimeout: 120_000,
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
    if (!backendUrl) return [];

    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
