import { readFile } from 'node:fs/promises';

/** Prints what is new in this version, for the page of the release. It comes from CHANGELOG.md. */

const { version } = JSON.parse(await readFile('package.json', 'utf8')) as { version: string };
const parts = (await readFile('CHANGELOG.md', 'utf8')).split(/^## /m);
const mine = parts.find((part) => part.split(/\r?\n/)[0]?.trim() === version);
if (!mine) throw new Error(`CHANGELOG.md says nothing about version ${version}.`);

console.log(`**Download \`Gargantua.exe\` below, double-click it, and play.** Nothing to install, and no account.

- It is for Windows 10 or newer. The first start takes a few seconds longer, because the game unpacks itself.
- Windows may say "Windows protected your PC", because the program has no paid digital signature. Click
  **More info**, and then **Run anyway**. All of the code is public, and GitHub itself has built this file from it.
- You can also play in your browser: https://alyashraf184.github.io/Gargantua/

# What is new

${mine.split(/\r?\n/).slice(1).join('\n').trim()}`);
