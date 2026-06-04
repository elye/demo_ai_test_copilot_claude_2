import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Serve index.html from the repo root.
export default defineConfig({
  root: __dirname,
  plugins: [react()],
});
