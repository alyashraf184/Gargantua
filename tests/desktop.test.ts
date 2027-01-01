import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { gameFile, HOME } from '../desktop/gameFiles';
import { photoPath } from '../desktop/photos';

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

describe('the photos of the desktop program', () => {
  const photo = { url: 'blob:gargantua://game/1f0e', mime: 'image/png', name: 'gargantua-trappist-1e-2027-01-05-090307.png' };

  it('go into a folder of their own', () => {
    expect(photoPath('C:\\Pictures', photo)).toBe(path.join('C:\\Pictures', 'Gargantua', photo.name));
  });

  it.each([
    ['something from the internet', { url: 'https://example.com/a.png' }],
    ['a blob of another page', { url: 'blob:https://example.com/1f0e' }],
    ['a program', { mime: 'application/octet-stream', name: 'gargantua-trappist-1e.exe' }],
    ['a program that only calls itself a picture', { name: 'gargantua-trappist-1e.png.exe' }],
    ['a name that leads to another folder', { name: '..\\..\\gargantua-a.png' }],
    ['the same with the other slash', { name: '../gargantua-a.png' }],
    ['a name that the game would never use', { name: 'holiday.png' }],
  ])('are never %s', (_, strange) => {
    expect(photoPath('C:\\Pictures', { ...photo, ...strange })).toBeUndefined();
  });
});
