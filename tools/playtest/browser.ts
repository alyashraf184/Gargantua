import { chromium, type Page } from 'playwright-core';
import { createServer } from 'vite';

/** The keys a player uses, by the names browsers give them. */
export type Key = 'KeyA' | 'KeyD' | 'KeyE' | 'KeyF' | 'KeyL' | 'KeyR' | 'KeyW' | 'Space' | 'Escape' | 'Enter';

export interface Game {
  page: Page;
  /** Everything the browser complained about. Should stay empty. */
  complaints: string[];
  close(): Promise<void>;
}

/** Starts the game on this computer and opens it in Chrome. */
export async function startGame(isVisible: boolean): Promise<Game> {
  const server = await createServer({ server: { port: 5190, host: 'localhost' }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls?.local[0];
  if (!url) throw new Error('The game could not be started.');

  const browser = await chromium.launch({ channel: 'chrome', headless: !isVisible });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const complaints: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') complaints.push(message.text());
  });
  page.on('pageerror', (error) => complaints.push(String(error.stack)));
  await page.goto(url);
  await waitForGame(page);
  return {
    page,
    complaints,
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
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
