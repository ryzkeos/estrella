import type { NextConfig } from "next";

const backend_url = (process.env.BACKEND_URL ?? "http://127.0.0.1:4055").replace(/\/$/, "");
const extra_origins = (process.env.ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "100.*.*.*", "172.*.*.*", "*.local", "*.lan", ...extra_origins],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend_url}/api/:path*` }];
  },
};

export default config;
