import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `@/…` resolves to src/ (shadcn convention, see components.json).
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Cloudflare Pages Functions (functions/) don't run under Vite. During `npm run dev` and
  // `npm run preview`, forward /api/* to `npm run preview:pages` on :8788 when it is running.
  // Host is kept as-is so the function's same-site Origin check still passes.
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8788' } } },
  preview: { proxy: { '/api': { target: 'http://127.0.0.1:8788' } } },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    // Three.js is lazy-loaded into its own chunk; it is larger than Vite's default warning size.
    chunkSizeWarningLimit: 800,
  },
});
