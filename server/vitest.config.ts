import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./test-setup.ts'],
    maxWorkers: 1,
    isolate: false,
    // `tsc` build output also contains compiled copies of the tests.
    exclude: [...configDefaults.exclude, 'dist/**'],
  },
});
