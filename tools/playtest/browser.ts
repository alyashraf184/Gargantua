import { chromium, type Page } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build, createServer, preview } from 'vite';
import { watchWords } from './wordWatch';

/** The keys a player uses, by the names browsers give them. */
export type Key = 'KeyA' | 'KeyD' | 'KeyE' | 'KeyF' | 'KeyL' | 'KeyR' | 'KeyW' | 'Space' | 'Escape' | 'Enter' | 'ArrowUp';

export interface Game {
  page: Page;
  /** Everything the browser complained about. Should stay empty. */
  complaints: string[];
  /** Words that lay on top of other words. Should stay empty, too. */
  crossedWords: string[];
  close(): Promise<void>;
}

/** With `--mode pictures`, one picture is kept of so many frames. That is one every three seconds. */
const FRAMES_PER_PICTURE = 180;

/**
 * Starts the game on this computer and opens it in Chrome.
 *
 * @param name for the folder with the pictures, if there are any
 */
export async function startGame(name: string): Promise<Game> {
  const server = await createServer({ server: { port: 5190, host: 'localhost' }, logLevel: 'error' });
  await server.listen();
  const game = await openInChrome(server.resolvedUrls?.local[0], name, () => server.close());
  await waitForGame(game.page);
  return game;
}

/** An empty page that can load single parts of the game, to try them one by one. */
export async function startEmptyPage(name: string): Promise<Game> {
  const server = await createServer({ server: { port: 5192, host: 'localhost' }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls?.local[0];
  const empty = { contentType: 'text/html', body: '<!doctype html><title>Empty</title>' };
  return openInChrome(url && `${url}empty.html`, name, () => server.close(), (page) =>
    page.route('**/empty.html', (route) => route.fulfill(empty)),
  );
}

/**
 * Builds the game exactly as it will be on the website, and opens that. Only there, the
 * browser follows our security rules. They can block things that work on the dev server.
 *
 * There is no `window.gargantua` in it. A robot only knows what is written on the screen.
 */
export async function startFinishedGame(name: string): Promise<Game> {
  const outDir = path.resolve('playtest-output/finished');
  // Vitest says that all of this is only a test, and then the build would keep the door for robots.
  const { NODE_ENV } = process.env;
  process.env.NODE_ENV = 'production';
  await build({ logLevel: 'error', build: { outDir, emptyOutDir: true } });
  process.env.NODE_ENV = NODE_ENV;
  const server = await preview({ preview: { port: 5191, host: 'localhost' }, build: { outDir }, logLevel: 'error' });
  return openInChrome(server.resolvedUrls?.local[0], name, () => server.close());
}

async function openInChrome(
  url: string | undefined,
  name: string,
  stop: () => Promise<void>,
  prepare: (page: Page) => Promise<unknown> = () => Promise.resolve(),
): Promise<Game> {
  if (!url) throw new Error('The game could not be started.');
  const { MODE } = import.meta.env;
  const browser = await chromium.launch({ channel: 'chrome', headless: MODE !== 'show' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const complaints: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') complaints.push(message.text());
  });
  page.on('pageerror', (error) => complaints.push(String(error.stack)));
  // A browser shares a real controller with every window. Without this, somebody who plays in
  // another window steers the robot, too. That has really happened.
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }));
  const crossedWords = await watchWords(page);
  await page.addInitScript(readLessons, LESSON_MS);
  await prepare(page);
  if (MODE === 'pictures') await takePictures(page, path.resolve('playtest-output/pictures', name));
  await page.goto(url);
  return {
    page,
    complaints,
    crossedWords,
    close: async () => {
      await browser.close();
      await stop();
    },
  };
}

/** So long does the robot need to read one of the short lessons. */
const LESSON_MS = 900;

/**
 * The first time with everything, the game stops and explains it. Nobody tells the robot when
 * that happens. So something in the page reads every lesson for it, and then goes on.
 *
 * It runs inside of the page, so it cannot use anything from outside of this function.
 */
function readLessons(readMs: number): void {
  const known = new WeakMap<Element, number>();
  setInterval(() => {
    const lesson = document.querySelector('.lesson:not(.is-leaving)');
    if (!lesson) return;
    const since = known.get(lesson) ?? performance.now();
    known.set(lesson, since);
    if (performance.now() - since > readMs) lesson.querySelector<HTMLElement>('.lesson__go')?.click();
  }, 100);
}

/**
 * A robot only notices what it was told to look for. With these pictures, a person can see
 * afterwards what the whole game looked like. Every name is the number of seconds since the start.
 */
async function takePictures(page: Page, folder: string): Promise<void> {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const begin = performance.now();
  const chrome = await page.context().newCDPSession(page);
  chrome.on('Page.screencastFrame', ({ data, sessionId }) => {
    const seconds = String(Math.round((performance.now() - begin) / 1000)).padStart(5, '0');
    writeFileSync(path.join(folder, `${seconds}.jpg`), Buffer.from(data, 'base64'));
    // Chrome waits for this before it sends the next one. At the very end, nobody listens any more.
    chrome.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await chrome.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: FRAMES_PER_PICTURE });
}

export async function waitForGame(page: Page): Promise<void> {
  await page.waitForFunction(() => 'gargantua' in window);
}

/** Loads the brains of the robots into the page. It has to be done again after every refresh. */
export async function wakeLivePlayer(page: Page): Promise<void> {
  await page.addScriptTag({ type: 'module', url: '/tools/playtest/livePlayer.ts' });
  await page.waitForFunction(() => window.livePlayer !== undefined);
}

export const wait = (seconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));
