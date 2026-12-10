import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  base: './', // Essential for Electron to load assets correctly
  build: {
    rollupOptions: {
      output: {
        // Vendor-split the heavy markdown stack so no single chunk
        // crosses Vite's 500 kB warning line (the lazy MarkdownRenderer
        // chunk itself shrinks to just the component code).
        manualChunks: {
          'katex-vendor': ['katex'],
          'markdown-vendor': ['react-markdown', 'remark-gfm', 'remark-math', 'rehype-katex'],
          'highlighter-vendor': ['react-syntax-highlighter'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  }
});
