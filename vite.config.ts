import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { licenses } from './tools/build/licenses.ts';
import { linkPreview } from './tools/build/linkPreview.ts';

/**
 * The full web address of the folder where index.html is. If the game moves, change it here.
 *
 * With it, chat programs show a picture next to a link to the game. If it is empty, they
 * only show the title and the description. Nothing else depends on it.
 * (A shop like itch.io makes this card from your page there. Then leave it empty.)
 */
const SITE_URL: string = 'https://alyashraf184.github.io/Gargantua/';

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
  plugins: [contentSecurityPolicy(), linkPreview(SITE_URL), licenses()],
  build: {
    // Phaser itself is large. This only silences a warning about its size.
    chunkSizeWarningLimit: 3000,
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
