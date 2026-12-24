import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/**
 * Paints desktop/icon.ico with the art code of the game. Run `npm run icon` after
 * changing iconPicture.ts. The result is kept in git, so nobody else needs to.
 */

const SIZES = [256, 128, 64, 48, 32, 24, 16];

const server = await createServer({ server: { port: 5191, host: 'localhost' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.goto('http://localhost:5191/');
const pictures = await page.evaluate(async (sizes) => {
  const address = '/tools/desktop/iconPicture.ts';
  const { iconPicture } = (await import(address)) as typeof import('./iconPicture');
  return sizes.map(iconPicture);
}, SIZES);
await browser.close();
await server.close();

await writeFile('desktop/icon.ico', icoFile(pictures.map((url) => Buffer.from(url.split(',')[1] ?? '', 'base64'))));
console.log(`Painted desktop/icon.ico in ${SIZES.length} sizes.`);

/** An .ico file is a small table of contents, followed by one PNG picture per size. */
function icoFile(pngs: readonly Buffer[]): Buffer {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2); // 1 means icon
  head.writeUInt16LE(pngs.length, 4);
  let start = head.length + pngs.length * 16;
  const table = pngs.map((png, i) => {
    const line = Buffer.alloc(16);
    line.writeUInt8((SIZES[i] ?? 0) % 256, 0); // width and height, where 0 means 256
    line.writeUInt8((SIZES[i] ?? 0) % 256, 1);
    line.writeUInt16LE(1, 4);
    line.writeUInt16LE(32, 6); // bits per dot
    line.writeUInt32LE(png.length, 8);
    line.writeUInt32LE(start, 12);
    start += png.length;
    return line;
  });
  return Buffer.concat([head, ...table, ...pngs]);
}
