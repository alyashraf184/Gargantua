import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { access, copyFile, mkdir, open, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';

/**
 * The rules for updates. A program that replaces itself is the most dangerous thing that a game
 * can do. So it trusts nothing: only our own page on GitHub, only over an encrypted connection,
 * only one file with one name, and only if its fingerprint is right.
 */

const PROJECT = 'alyashraf184/Gargantua';
export const LATEST = `https://api.github.com/repos/${PROJECT}/releases/latest`;
/** For people, if the program cannot replace itself. */
export const RELEASE_PAGE = `https://github.com/${PROJECT}/releases/latest`;
const DOWNLOADS = `https://github.com/${PROJECT}/releases/download/`;
/** The whole game in one file. The name must be the same in tools/desktop/oneFile.ts. */
export const FILE_NAME = 'Gargantua.exe';

/** GitHub answers at the first two addresses, and keeps its big files at the others. */
const HOSTS: ReadonlySet<string> = new Set([
  'api.github.com',
  'github.com',
  'release-assets.githubusercontent.com',
  'objects.githubusercontent.com',
]);

/** Three times as big as the game is today. More than that is not our game. */
const MOST_BYTES = 400 * 1024 * 1024;

export interface Release {
  version: string;
  url: string;
  size: number;
  /** The fingerprint of the file. If a single letter of the file changes, all of it changes. */
  sha256: string;
}

/** May the updater talk to this address? Everything else is blocked. */
export function mayConnect(address: string): boolean {
  if (!URL.canParse(address)) return false;
  const { protocol, host, username } = new URL(address);
  return protocol === 'https:' && username === '' && HOSTS.has(host);
}

const numbersOf = (version: string): number[] | undefined =>
  /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version) ? version.split('.').map(Number) : undefined;

/** Is the first version newer than the second one? Numbers count, so 2.10.0 is newer than 2.9.0. */
export function isNewer(version: string, than: string): boolean {
  const [a, b] = [numbersOf(version), numbersOf(than)];
  if (!a || !b) return false;
  const first = a.findIndex((number, i) => number !== b[i]);
  return first !== -1 && a[first]! > b[first]!;
}

/** Reads the answer of GitHub. @returns undefined if anything about it is not exactly as it should be */
export function readRelease(answer: unknown): Release | undefined {
  const { tag_name: tag, draft, prerelease, assets } = (answer ?? {}) as Record<string, unknown>;
  if (typeof tag !== 'string' || !tag.startsWith('v') || draft === true || prerelease === true || !Array.isArray(assets)) return undefined;
  const version = tag.slice(1);
  if (!numbersOf(version)) return undefined;
  const file = assets.find((it: unknown) => (it as { name?: unknown } | null)?.name === FILE_NAME) as Record<string, unknown> | undefined;
  const { browser_download_url: url, size, digest } = file ?? {};
  if (url !== `${DOWNLOADS}${tag}/${FILE_NAME}`) return undefined;
  if (typeof size !== 'number' || !(size > 0 && size <= MOST_BYTES)) return undefined;
  const sha256 = typeof digest === 'string' ? /^sha256:([0-9a-f]{64})$/.exec(digest)?.[1] : undefined;
  return sha256 === undefined ? undefined : { version, url, size, sha256 };
}

/**
 * Writes the new version next to the saved game, and measures its fingerprint on the way. A file
 * that is too long, too short or not the right one is thrown away.
 *
 * @param onProgress how much of it is there, from 0 to 1
 */
export async function receive(
  body: AsyncIterable<Uint8Array>,
  { size, sha256 }: Pick<Release, 'size' | 'sha256'>,
  place: string,
  onProgress: (share: number) => void,
): Promise<void> {
  await mkdir(path.dirname(place), { recursive: true });
  const file = await open(place, 'w');
  const fingerprint = createHash('sha256');
  let length = 0;
  let isRight = false;
  try {
    for await (const part of body) {
      length += part.byteLength;
      if (length > size) throw new Error('The new version is bigger than it should be.');
      fingerprint.update(part);
      await file.writeFile(part);
      onProgress(length / size);
    }
    isRight = length === size && fingerprint.digest('hex') === sha256;
    if (!isRight) throw new Error('The new version is not the file that it should be.');
  } finally {
    await file.close();
    if (!isRight) await rm(place, { force: true });
  }
}

/** Can the file that somebody has double-clicked be replaced? It may be gone, or in a folder that nobody may change. */
export async function canReplace(launcher: string | undefined): Promise<boolean> {
  if (!launcher || !path.isAbsolute(launcher) || path.extname(launcher).toLowerCase() !== '.exe') return false;
  try {
    const isFile = (await stat(launcher)).isFile();
    await access(launcher, constants.W_OK);
    const trial = `${launcher}.trial`;
    await (await open(trial, 'w')).close();
    await rm(trial);
    return isFile;
  } catch {
    return false;
  }
}

/** A virus scanner may hold a fresh file for a moment. */
const TRIES = 10;
const PAUSE_MS = 400;

/**
 * Puts the new version in the place of the old one. First it is copied next to it, and then both
 * change their names. So there is a whole game at every moment, also if the power goes out.
 */
export async function replace(launcher: string, fresh: string): Promise<void> {
  const beside = `${launcher}.new`;
  await copyFile(fresh, beside);
  for (let i = 1; ; i++) {
    try {
      await rename(beside, launcher);
      break;
    } catch (problem) {
      if (i === TRIES) {
        await rm(beside, { force: true });
        throw problem;
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  }
  await rm(fresh, { force: true });
}
