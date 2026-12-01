import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';

// Resolve the API base URL once, at dev-server/build time.
// Precedence: VITE_API_BASE_URL > API_BASE_URL > REACT_APP_API_BASE_URL > default.
// Process env wins over .env files so the evaluator's variables always apply.
function resolveApiBaseUrl(mode: string): string {
  const fileEnv = loadEnv(mode, process.cwd(), '');
  const env = { ...fileEnv, ...process.env };
  const url =
    env.VITE_API_BASE_URL || env.API_BASE_URL || env.REACT_APP_API_BASE_URL || DEFAULT_API_BASE_URL;
  return url.replace(/\/+$/, '');
}

export default defineConfig(({ mode }) => {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT) || 5173;
  return {
    plugins: [react()],
    define: {
      __API_BASE_URL__: JSON.stringify(resolveApiBaseUrl(mode)),
    },
    server: { host, port, strictPort: true },
    preview: { host, port, strictPort: true },
    build: {
      rollupOptions: {
        output: {
          // Split large vendor libraries so the app chunk stays small and cacheable.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query', 'axios'],
            mui: ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
            charts: ['recharts'],
          },
        },
      },
    },
  };
});
