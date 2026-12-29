import { readdirSync, readFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';

/**
 * The game contains code that other people gave away for free. The only thing they ask
 * for is that their license text travels along with it. This collects all those texts
 * into one file, licenses.txt, every time the game is built. So it is never out of date.
 */

const FILE_NAME = 'licenses.txt';

/**
 * Phaser has the work of other people inside of it, too. Their notices stand at the top
 * of these files, but they get lost when the game is squeezed into one small file.
 */
const INSIDE_PHASER: Readonly<Record<string, string>> = {
  'Matter.js': 'src/physics/matter-js/lib/license.js',
  'poly-decomp': 'src/physics/matter-js/poly-decomp/index.js',
  Earcut: 'src/geom/polygon/Earcut.js',
  'Simplify.js': 'src/geom/polygon/Simplify.js',
  RBush: 'src/structs/RTree.js',
  psrdnoise: 'src/renderer/webgl/shaders/src/NoiseSimplex2D.frag',
  'base64-arraybuffer': 'src/utils/base64/ArrayBufferToBase64.js',
};

const INTRODUCTION = `Gargantua contains free software made by other people. Thank you!
These are their names and their licenses.`;

export function licenses(): Plugin {
  return {
    name: 'licenses',
    apply: 'build',
    // Tells anybody who looks at the page where the texts are.
    transformIndexHtml: () => [
      { tag: 'link', attrs: { rel: 'license', href: `./${FILE_NAME}` }, injectTo: 'head' },
    ],
    generateBundle(_options, bundle) {
      const files = Object.values(bundle).flatMap((part) => (part.type === 'chunk' ? part.moduleIds : []));
      this.emitFile({ type: 'asset', fileName: FILE_NAME, source: licenseTexts(files) });
    },
  };
}

/** @param files every source file that ended up in the game. */
export function licenseTexts(files: readonly string[]): string {
  const folders = withDependencies(new Set(files.map(packageFolder).filter((folder) => folder !== undefined)));
  const parts = [...folders].flatMap((folder) => {
    const { name, version } = readPackage(folder);
    const own = chapter(`${name} ${version}`, licenseOf(folder));
    if (name !== 'phaser') return [own];
    const inside = Object.entries(INSIDE_PHASER).map(([title, file]) =>
      chapter(`${title} (a part of Phaser)`, noticeIn(readFileSync(path.join(folder, file), 'utf8'), file)),
    );
    return [own, ...inside];
  });
  return `${[INTRODUCTION, ...parts].join('\n\n\n')}\n`;
}

interface Package {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
}

const readPackage = (folder: string): Package =>
  JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8')) as Package;

/** The folder of the package that a file belongs to. Our own files belong to none. */
function packageFolder(file: string): string | undefined {
  return /^[^\0]*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+(?=[\\/])/.exec(file)?.[0];
}

/** Packages are built from other packages. Phaser, for example, needs eventemitter3. */
function withDependencies(folders: Set<string>): Set<string> {
  // A set also visits everything that is added to it on the way.
  for (const folder of folders) {
    for (const name of Object.keys(readPackage(folder).dependencies ?? {})) {
      const found = findPackageJSON(name, path.join(folder, 'package.json'));
      if (!found) throw new Error(`Could not find the package "${name}".`);
      folders.add(path.dirname(found));
    }
  }
  return folders;
}

function licenseOf(folder: string): string {
  const file = readdirSync(folder).find((name) => /^licen[cs]e/i.test(name));
  // Better no build at all than one that quietly leaves somebody out.
  if (!file) throw new Error(`There is no license text in ${folder}.`);
  return readFileSync(path.join(folder, file), 'utf8').trim();
}

/** The comment in a source file that says who wrote it. */
export function noticeIn(source: string, file: string): string {
  const comments = source.match(/\/\*[\s\S]*?\*\/|(?:^[ \t]*\/\/.*(?:\r?\n|$))+/gm) ?? [];
  const notice =
    comments.find((comment) => comment.includes('Copyright (c)')) ??
    comments.find((comment) => comment.includes('@author'));
  if (!notice) throw new Error(`There is no license notice in ${file} any more.`);
  return notice
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\/\*+|\*+\/|\*|\/\/) ?/, '').trimEnd())
    .join('\n')
    .trim();
}

function chapter(title: string, text: string): string {
  return `${title}\n${'='.repeat(title.length)}\n\n${text}`;
}
