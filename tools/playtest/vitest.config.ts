import { defineConfig } from 'vitest/config';

/** For `npm run playtest`: slow tests that play the real game in Chrome. */
export default defineConfig({
  test: {
    include: ['tools/playtest/**/*.play.ts'],
    testTimeout: 20 * 60 * 1000,
    hookTimeout: 60 * 1000,
    fileParallelism: false,
    // Stop at the first problem, because every step builds on the one before.
    bail: 1,
  },
});
