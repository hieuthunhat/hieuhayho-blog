import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Emulator-backed integration tests; CI runners are slower than dev machines.
    testTimeout: 15_000,
    globals: true,
    setupFiles: ['./test-setup.ts'],
    maxWorkers: 1,
    isolate: false,
    // `tsc` build output also contains compiled copies of the tests.
    exclude: [...configDefaults.exclude, 'dist/**'],
  },
});
