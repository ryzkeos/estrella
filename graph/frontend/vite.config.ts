import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api_target = env.VITE_API_TARGET || 'http://localhost:4051';
  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 6051,
      strictPort: true,
      allowedHosts: true,
      proxy: {
        '/api': { target: api_target, changeOrigin: true },
        '/uploads': { target: api_target, changeOrigin: true },
      },
    },
  };
});
