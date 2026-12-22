import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false
  },
  server: {
    port: 5173,
    proxy: {
      '/health': { target: 'http://127.0.0.1:3000' },
      '/ws': { target: 'ws://127.0.0.1:3000', ws: true }
    }
  }
});
