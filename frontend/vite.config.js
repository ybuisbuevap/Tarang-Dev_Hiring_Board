import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/jobs': 'http://localhost:4000',
      '/trigger': 'http://localhost:4000',
      '/health': 'http://localhost:4000',
      '/ping': 'http://localhost:4000',
    },
  },
});
