import { flipFuses, FuseV1Options, FuseVersion } from '@electron/fuses';
import { packager } from '@electron/packager';
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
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

await rm(`${PARTS}/game`, { recursive: true, force: true });
await cp('dist', `${PARTS}/game`, { recursive: true });
const about = { name: 'gargantua', productName: 'Gargantua', version, description, type: 'module', main: 'main.js' };
await writeFile(`${PARTS}/package.json`, JSON.stringify(about));

const [folder] = await packager({
  dir: PARTS,
  out: 'release',
  name: 'Gargantua',
  platform: 'win32',
  arch: 'x64',
  electronVersion: devDependencies.electron,
  icon: 'desktop/icon.ico',
  // One closed package instead of loose files.
  asar: true,
  prune: false,
  overwrite: true,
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

await cp('node_modules/phaser/LICENSE.md', path.join(folder, 'LICENSE.phaser.md'));
await rm(PARTS, { recursive: true });
console.log(`Done. Double-click ${program}`);
