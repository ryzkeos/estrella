import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api_target = env.VITE_API_TARGET || 'http://localhost:4031';
  return {
    plugins: [react()],
    server: {
      port: 6031,
      strictPort: true,
      proxy: {
        '/api': { target: api_target, changeOrigin: true },
        '/uploads': { target: api_target, changeOrigin: true },
      },
    },
  };
});
