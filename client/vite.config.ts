import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Same address for pages and API, as in production, so the login cookie just works.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
