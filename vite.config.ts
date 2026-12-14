import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The page calls the API on its own origin under /api. In the image Caddy forwards that; in
// development Vite does, to a holdfast or holdfast-ex API. SSE streams through unbuffered.
const API = process.env['HOLDFAST_API'] || 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: API, changeOrigin: false } } },
});
