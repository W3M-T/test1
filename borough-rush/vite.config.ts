import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './', // the build must run from any sub-path (static host, zip, artifact)
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  worker: { format: 'es' },
  build: { target: 'es2023', chunkSizeWarningLimit: 4000 },
  // BR_NO_HMR: several agents edit at once, and a hot reload would restart a page mid-screenshot.
  server: { port: 5173, strictPort: false, hmr: process.env.BR_NO_HMR ? false : undefined },
});
