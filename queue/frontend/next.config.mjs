const backend_url = process.env.BACKEND_URL ?? "http://127.0.0.1:4053";
const dev_origins = (process.env.ALLOWED_DEV_ORIGINS ?? "192.168.*.*,10.*.*.*, 100.*.*.*,172.*.*.*,*.local")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

const config = {
  reactStrictMode: true,
  allowedDevOrigins: dev_origins,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend_url}/api/:path*` }];
  },
};

export default config;
