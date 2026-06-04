import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['engine/tests/**/*.test.ts'],
    testTimeout: 30000,
  },
});
