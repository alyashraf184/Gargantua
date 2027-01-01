import { flipFuses, FuseV1Options, FuseVersion } from '@electron/fuses';
import { packager } from '@electron/packager';
import { cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * The last step of `npm run app`. Puts the finished game and the window around it
 * into one folder with a Gargantua.exe that runs without Node.js or a browser.
 */

const PARTS = 'release/parts';

const { version, description, devDependencies } = JSON.parse(await readFile('package.json', 'utf8')) as {
  version: string;
  description: string;
  devDependencies: Record<string, string>;
};

/*
 * The fingerprints of all files of this Electron version. They came with npm, which has
 * already checked them. So nobody can slip us a changed Electron, and once the file is on
 * this computer, the program can be built without internet.
 */
const checksums = JSON.parse(await readFile('node_modules/electron/checksums.json', 'utf8')) as Record<string, string>;

await rm(`${PARTS}/game`, { recursive: true, force: true });
await cp('dist', `${PARTS}/game`, { recursive: true });
// This picture is only for links to the website.
await rm(`${PARTS}/game/preview.jpg`, { force: true });
// Never change this name: the saved game is stored in a folder that is called the same.
const about = { name: 'gargantua', productName: 'Gargantua', version, description, type: 'module', main: 'main.js' };
await writeFile(`${PARTS}/package.json`, JSON.stringify(about));

const [folder] = await packager({
  dir: PARTS,
  out: 'release',
  name: 'Gargantua',
  platform: 'win32',
  arch: 'x64',
  electronVersion: devDependencies.electron,
  download: { checksums },
  icon: 'desktop/icon.ico',
  // One closed package instead of loose files.
  asar: true,
  prune: false,
  overwrite: true,
  appCopyright: `Gargantua, ${new Date().getFullYear()}`,
  win32metadata: { FileDescription: 'Gargantua', ProductName: 'Gargantua', CompanyName: 'Gargantua' },
});
if (!folder) throw new Error('The program could not be packed.');

/*
 * Electron can also be used as a tool for developers. These switches are burned into
 * the .exe and turn all of that off, so nobody can use our game to run other code.
 */
const program = path.resolve(folder, 'Gargantua.exe');
await flipFuses(program, {
  version: FuseVersion.V1,
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
  [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
});

/*
 * The browser inside of the program brings its own words in more than 50 languages, for
 * windows that the game never opens. English is enough, and it saves a lot of space.
 */
const languages = path.join(folder, 'locales');
const spare = (await readdir(languages)).filter((file) => file.endsWith('.pak') && file !== 'en-US.pak');
for (const file of spare) await rm(path.join(languages, file));

// The names and licenses of everybody whose work is in the game. The two other license
// files in this folder belong to Electron, the browser around it.
await cp('dist/licenses.txt', path.join(folder, 'LICENSES.gargantua.txt'));
await rm(PARTS, { recursive: true });
console.log(`Done. Double-click ${program}`);
