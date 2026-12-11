import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API has no CORS policy, so the dev server forwards /api to it and the browser sees one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5162'
    }
  }
});
