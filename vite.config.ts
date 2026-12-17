import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5186,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8765',
      '/media': 'http://127.0.0.1:8765',
      '/gestao': 'http://127.0.0.1:8765',
      '/account': 'http://127.0.0.1:8765',
      '/static': 'http://127.0.0.1:8765',
    },
  },
});
