import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { gameFile, HOME } from '../desktop/gameFiles';

/** A pretend program folder: the game inside, and a private file right next to it. */
let base = '';
let game = '';

beforeAll(async () => {
  base = await mkdtemp(path.join(tmpdir(), 'gargantua-test-'));
  game = path.join(base, 'game');
  await mkdir(game);
  await writeFile(path.join(game, 'index.html'), '<p>hello</p>');
  await writeFile(path.join(game, 'notes.txt'), 'not a part of the game');
  await writeFile(path.join(base, 'private.html'), 'secret');
});

afterAll(() => rm(base, { recursive: true }));

const ask = (address: string, method = 'GET'): Promise<Response> =>
  gameFile(new Request(address, { method }), game);

describe('the files of the desktop program', () => {
  it('hands out the game', async () => {
    const answer = await ask(HOME);
    expect(answer.status).toBe(200);
    expect(answer.headers.get('content-type')).toContain('text/html');
    expect(await answer.text()).toBe('<p>hello</p>');
  });

  it.each([
    ['another address', 'gargantua://elsewhere/index.html'],
    ['a kind of file the game does not have', 'gargantua://game/notes.txt'],
    ['a file that does not exist', 'gargantua://game/missing.html'],
    ['the folder itself', 'gargantua://game/'],
    ['a file outside of the folder', 'gargantua://game/..%2Fprivate.html'],
    ['the same with the other slash', 'gargantua://game/..%5Cprivate.html'],
    ['a broken address', 'gargantua://game/%E0%A4%A.html'],
  ])('refuses %s', async (_, address) => {
    expect((await ask(address)).status).toBe(404);
  });

  it('only lets the game read, never write', async () => {
    expect((await ask(HOME, 'POST')).status).toBe(404);
  });
});
