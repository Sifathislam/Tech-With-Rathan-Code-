import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return defineConfig({
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 5173, // dev server should be 5173 by default
      strictPort: true,
      watch: {
        usePolling: true,
      },
    },
    preview: {
      port: 4173, // preview should run on 4173 (separate from dev)
      strictPort: true,
    },
    define: {
      'import.meta.env.VITE_BACKEND_URL': JSON.stringify(env.VITE_BACKEND_URL),
    },
    build: {
      outDir: 'dist',
    },
    // 👇 this makes sure SPA routes fallback to index.html
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  });
};
