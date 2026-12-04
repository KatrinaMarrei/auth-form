import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/core.ts'],
      thresholds: { lines: 85, functions: 90, branches: 75, statements: 85 },
    },
  },
});
