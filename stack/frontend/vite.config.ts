import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api_target = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:4054';
const proxy = {
  '/api': { target: api_target, changeOrigin: true },
  '/uploads': { target: api_target, changeOrigin: true },
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 6054,
    strictPort: true,
    allowedHosts: true,
    proxy,
  },
  preview: {
    host: '0.0.0.0',
    port: 6054,
    strictPort: true,
    allowedHosts: true,
    proxy,
  },
});
