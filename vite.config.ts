import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * A Content Security Policy is a list of rules the browser enforces for us.
 * This one says: only run code that came with the game, and never talk to any
 * other server. Even if a bad script sneaked in, it could not send data out.
 * It is added to the finished build only, because the dev server needs its own
 * connection for live reloading.
 */
const SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  // Relative paths, so the build also works from a sub-folder on a website.
  base: './',
  plugins: [contentSecurityPolicy()],
  build: {
    // Phaser itself is large. This only silences a warning about its size.
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
