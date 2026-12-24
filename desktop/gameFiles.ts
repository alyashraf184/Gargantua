import { readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * The game's own private address inside the program, like "https" for a website.
 * It exists only on this computer. Saved games are tied to it, so never change it.
 */
export const SCHEME = 'gargantua';
const HOST = 'game';
export const HOME = `${SCHEME}://${HOST}/index.html`;

/** The only kinds of files the game is made of. Anything else is refused. */
const KINDS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const refuse = (): Response => new Response('Not here.', { status: 404 });

/** Hands out one file from the game's folder, and never one from outside of it. */
export async function gameFile(request: Request, folder: string): Promise<Response> {
  const root = path.resolve(folder);
  try {
    const { host, pathname } = new URL(request.url);
    const file = path.join(root, decodeURIComponent(pathname));
    const kind = KINDS[path.extname(file)];
    const isInside = file.startsWith(root + path.sep);
    if (request.method !== 'GET' || host !== HOST || !kind || !isInside) return refuse();
    const content = new Uint8Array(await readFile(file));
    return new Response(content, {
      headers: { 'content-type': kind, 'x-content-type-options': 'nosniff' },
    });
  } catch {
    // A broken address, or a file that does not exist.
    return refuse();
  }
}
