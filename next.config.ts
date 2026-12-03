import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // AI requests (bill reading, WattBot) can take longer than the 30-second default
    proxyTimeout: 120_000,
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
    if (!backendUrl) return [];

    return [
      {
        source: "/api/:path*",
        destination: process.env.VERCEL_ENV === "preview" && process.env.PREVIEW_BACKEND_OIDC === "true"
          ? "/preview-api/:path*"
          : `${backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
