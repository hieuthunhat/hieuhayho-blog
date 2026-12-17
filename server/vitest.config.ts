import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: true,
    setupFiles: ['./test-setup.ts'],
    maxWorkers: 1,
    isolate: false,
  },
});

