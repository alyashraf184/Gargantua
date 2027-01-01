import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { canReplace, FILE_NAME, isNewer, LATEST, mayConnect, readRelease, receive, RELEASE_PAGE, replace } from '../desktop/updates';
import oneFile from '../tools/desktop/oneFile.ts?raw';

/** A program that replaces itself has to be very careful. So most of these tests try to trick it. */

const SHA = 'a'.repeat(64);
const URL_ = `https://github.com/alyashraf184/Gargantua/releases/download/v2.1.0/${FILE_NAME}`;
const file = { name: FILE_NAME, size: 1000, digest: `sha256:${SHA}`, browser_download_url: URL_ };
const release = { tag_name: 'v2.1.0', draft: false, prerelease: false, assets: [{ name: 'notes.txt' }, file] };

describe('which version is newer', () => {
  it.each([
    ['2.0.1', '2.0.0', true],
    ['2.1.0', '2.0.9', true],
    ['3.0.0', '2.9.9', true],
    ['2.10.0', '2.9.0', true],
    ['2.0.0', '2.0.0', false],
    ['1.9.9', '2.0.0', false],
    ['2.0.0', '2.0.1', false],
    ['2.1', '2.0.0', false],
    ['latest', '2.0.0', false],
    ['2.1.0-beta', '2.0.0', false],
  ])('%s instead of %s: %s', (version, than, isIt) => {
    expect(isNewer(version, than)).toBe(isIt);
  });
});

describe('the answer of GitHub', () => {
  it('is understood', () => {
    expect(readRelease(release)).toEqual({ version: '2.1.0', url: URL_, size: 1000, sha256: SHA });
  });

  it.each([
    ['nothing', undefined],
    ['something else', 'hello'],
    ['no tag', { ...release, tag_name: undefined }],
    ['a strange tag', { ...release, tag_name: 'v2.1.0/../../evil' }],
    ['a draft', { ...release, draft: true }],
    ['a test version', { ...release, prerelease: true }],
    ['no files', { ...release, assets: [] }],
    ['a broken list of files', { ...release, assets: [null, 3] }],
    ['another file', { ...release, assets: [{ ...file, name: 'Setup.exe' }] }],
    ['a file from another project', { ...release, assets: [{ ...file, browser_download_url: URL_.replace('alyashraf184', 'somebody') }] }],
    ['a file from another website', { ...release, assets: [{ ...file, browser_download_url: 'https://example.com/Gargantua.exe' }] }],
    ['a file of another version', { ...release, assets: [{ ...file, browser_download_url: URL_.replace('v2.1.0', 'v1.0.0') }] }],
    ['no fingerprint', { ...release, assets: [{ ...file, digest: null }] }],
    ['a broken fingerprint', { ...release, assets: [{ ...file, digest: 'sha256:abc' }] }],
    ['an empty file', { ...release, assets: [{ ...file, size: 0 }] }],
    ['a file as big as a disk', { ...release, assets: [{ ...file, size: 1e12 }] }],
  ])('is refused if it has %s', (_, answer) => {
    expect(readRelease(answer)).toBeUndefined();
  });
});

describe('the line to the internet', () => {
  it.each([LATEST, RELEASE_PAGE, URL_, 'https://release-assets.githubusercontent.com/file?x=1', 'https://objects.githubusercontent.com/file'])(
    'may go to %s',
    (address) => expect(mayConnect(address)).toBe(true),
  );

  it.each([
    'http://github.com/alyashraf184',
    'https://github.com.example.com/',
    'https://example.com/github.com',
    'https://github.com@example.com/',
    'https://somebody@github.com/',
    'https://raw.githubusercontent.com/',
    'file:///C:/Windows/System32',
    'github.com',
    '',
  ])('may not go to "%s"', (address) => expect(mayConnect(address)).toBe(false));
});

describe('the new file', () => {
  let folder = '';
  beforeAll(async () => void (folder = await mkdtemp(path.join(tmpdir(), 'gargantua-update-'))));
  afterAll(() => rm(folder, { recursive: true }));

  const words = ['the ', 'new ', 'game'].map((it) => new TextEncoder().encode(it));
  const size = 12;
  const sha256 = createHash('sha256').update('the new game').digest('hex');
  async function* stream(parts = words): AsyncGenerator<Uint8Array> {
    yield* parts;
  }

  it('arrives piece by piece, and says how far it is', async () => {
    const place = path.join(folder, 'a', 'fresh.exe');
    const shares: number[] = [];
    await receive(stream(), { size, sha256 }, place, (share) => shares.push(share));
    expect(await readFile(place, 'utf8')).toBe('the new game');
    expect(shares.at(-1)).toBe(1);
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
  });

  it.each([
    ['is not the right one', stream, { size, sha256: SHA }],
    ['is too short', () => stream(words.slice(0, 2)), { size, sha256 }],
    ['never ends', () => stream([...words, ...words]), { size, sha256 }],
  ] as const)('is thrown away if it %s', async (_, body, wanted) => {
    const place = path.join(folder, 'bad.exe');
    await expect(receive(body(), wanted, place, () => {})).rejects.toThrow();
    expect(existsSync(place)).toBe(false);
  });

  it('is thrown away if the line breaks', async () => {
    const place = path.join(folder, 'broken.exe');
    async function* broken(): AsyncGenerator<Uint8Array> {
      yield words[0]!;
      throw new Error('no internet');
    }
    await expect(receive(broken(), { size, sha256 }, place, () => {})).rejects.toThrow('no internet');
    expect(existsSync(place)).toBe(false);
  });

  it('takes the place of the old one, and leaves nothing behind', async () => {
    const home = path.join(folder, 'downloads');
    await mkdir(home);
    const [launcher, fresh] = [path.join(home, 'My Gargantua.exe'), path.join(folder, 'fresh.exe')];
    await writeFile(launcher, 'the old game');
    await writeFile(fresh, 'the new game');
    expect(await canReplace(launcher)).toBe(true);
    await replace(launcher, fresh);
    expect(await readFile(launcher, 'utf8')).toBe('the new game');
    expect(await readdir(home)).toEqual(['My Gargantua.exe']);
    expect(existsSync(fresh)).toBe(false);
  });

  it('only ever replaces a program that is really there', async () => {
    const text = path.join(folder, 'letter.txt');
    await writeFile(text, 'dear blob');
    await mkdir(path.join(folder, 'folder.exe'));
    for (const place of [undefined, '', 'Gargantua.exe', text, path.join(folder, 'missing.exe'), path.join(folder, 'folder.exe')]) {
      expect(await canReplace(place), String(place)).toBe(false);
    }
  });
});

it('has the same name everywhere', () => {
  expect(oneFile).toContain(`release/${FILE_NAME}`);
});
