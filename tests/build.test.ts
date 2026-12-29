import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { licenseTexts, noticeIn } from '../tools/build/licenses';
import { previewTags } from '../tools/build/linkPreview';

describe('the licenses of everything inside the game', () => {
  const phaser = path.resolve('node_modules/phaser/dist/phaser.esm.js');
  const text = licenseTexts([path.resolve('src/main.ts'), phaser, '\0made-up-by-vite']);

  it.each([
    ['Phaser', 'Richard Davey, Phaser Studio Inc.'],
    ['eventemitter3, which Phaser needs', 'Copyright (c) 2014 Arnout Kazemier'],
    ['Matter.js', 'Copyright (c) Liam Brummitt'],
    ['Earcut', 'Copyright (c) 2016, Mapbox'],
    ['Simplify.js', 'Copyright (c) 2017, Vladimir Agafonkin'],
    ['psrdnoise', 'Copyright (c) 2021 Stefan Gustavson and Ian McEwan'],
    ['poly-decomp', 'Stefan Hedman'],
    ['base64-arraybuffer', 'Niklas von Hertzen'],
  ])('names %s', (_, author) => {
    expect(text).toContain(author);
  });

  it('stops the build when a notice is gone', () => {
    expect(() => noticeIn('// just code\nrun();', 'gone.js')).toThrow('gone.js');
  });

  it('takes the comment marks off a notice', () => {
    expect(noticeIn('// other\nrun();\n/*\n * Copyright (c) Somebody\n */', 'a.js')).toBe('Copyright (c) Somebody');
  });
});

describe('the card next to a link', () => {
  const values = (siteUrl: string): unknown[] => previewTags(siteUrl).map(({ attrs }) => attrs?.content);

  it('has no picture while the game has no web address', () => {
    expect(values('')).toEqual(['summary']);
  });

  it.each(['https://example.com/game', 'https://example.com/game/'])('finds the picture at %s', (siteUrl) => {
    expect(values(siteUrl)).toContain('https://example.com/game/preview.jpg');
  });

  it('refuses an address that chat programs could not open', () => {
    expect(() => previewTags('example.com')).toThrow('https://');
  });
});
