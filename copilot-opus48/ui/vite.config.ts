import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(root, '..');

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Allow importing the engine source that lives outside the UI root.
    fs: {
      allow: [repoRoot],
    },
  },
});
