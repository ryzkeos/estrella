import type { NextConfig } from "next";

const API_TARGET = process.env.API_TARGET ?? "http://127.0.0.1:4050";

const config: NextConfig = {
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "100.*.*.*", "172.*.*.*", "*.local"],
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_TARGET}/api/:path*` }];
  },
};

export default config;
