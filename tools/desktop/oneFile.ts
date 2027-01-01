import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';

/**
 * The last step of `npm run app:one`. Squeezes the folder that pack.ts has made into one file that
 * anybody can download and play. A free tool called NSIS does the work. GitHub's computers have it
 * already, and for your own there is https://nsis.sourceforge.io.
 */

const FOLDER = path.resolve('release/Gargantua-win32-x64');
/** The game looks for a file with this name when it updates itself. See desktop/updates.ts. */
const OUT = path.resolve('release/Gargantua.exe');

const { version } = JSON.parse(await readFile('package.json', 'utf8')) as { version: string };

const places = [
  process.env['MAKENSIS'],
  'C:/Program Files (x86)/NSIS/makensis.exe',
  'C:/Program Files/NSIS/makensis.exe',
];
const makensis = places.find((place) => place !== undefined && existsSync(place));
if (!makensis) throw new Error('NSIS is missing. Get it from https://nsis.sourceforge.io, or write its place into MAKENSIS.');
if (!existsSync(path.join(FOLDER, 'Gargantua.exe'))) throw new Error('Run "npm run app" first.');

await rm(OUT, { force: true });
const words = { OUT, FOLDER, ICON: path.resolve('desktop/icon.ico'), VERSION: version };
const defines = Object.entries(words).map(([name, value]) => `-D${name}=${value}`);
execFileSync(makensis, ['-V2', '-WX', '-INPUTCHARSET', 'UTF8', ...defines, path.resolve('tools/desktop/oneFile.nsi')], { stdio: 'inherit' });

const file = await readFile(OUT);
console.log(`Done. One file, ${Math.round(file.length / 1024 / 1024)} MB, version ${version}: ${OUT}`);
console.log(`Fingerprint (SHA-256): ${createHash('sha256').update(file).digest('hex')}`);
