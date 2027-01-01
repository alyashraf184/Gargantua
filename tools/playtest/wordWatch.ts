import type { Page } from 'playwright-core';

/** It looks this often. Words that only meet for a moment, while one of them leaves, are fine. */
const EVERY_MS = 600;

/**
 * Words on top of other words look broken, and no other test notices it. So this one looks
 * at every screen while a robot plays. It also finds words that stick out of the picture.
 *
 * @returns a list that grows. It should stay empty
 */
export async function watchWords(page: Page): Promise<string[]> {
  const found: string[] = [];
  const known = new Set<string>();
  const begin = performance.now();
  await page.exposeFunction('tellCrossedWords', (what: string) => {
    if (known.has(what)) return;
    known.add(what);
    found.push(`${what}, after ${Math.round((performance.now() - begin) / 1000)} s`);
  });
  await page.addInitScript(lookForCrossedWords, EVERY_MS);
  return found;
}

declare global {
  interface Window {
    tellCrossedWords(what: string): void;
  }
}

/** Runs inside of the page, so it cannot use anything from outside of this function. */
function lookForCrossedWords(everyMs: number): void {
  interface Word {
    says: string;
    left: number;
    top: number;
    right: number;
    bottom: number;
  }
  /** Something almost invisible cannot be in the way. */
  const SEEN = 0.6;

  const canBeSeen = (element: Element): boolean => {
    let all = 1;
    for (let it: Element | null = element; it; it = it.parentElement) {
      const { display, visibility, opacity } = getComputedStyle(it);
      all *= Number(opacity);
      if (display === 'none' || visibility === 'hidden' || all < SEEN) return false;
    }
    return true;
  };

  /** What is scrolled out of its box cannot be seen. */
  const cut = (box: Word, element: Element): Word => {
    const word = { ...box };
    for (let it = element.parentElement; it && it.id !== 'ui'; it = it.parentElement) {
      if (getComputedStyle(it).overflow === 'visible') continue;
      const { left, top, right, bottom } = it.getBoundingClientRect();
      word.left = Math.max(word.left, left);
      word.top = Math.max(word.top, top);
      word.right = Math.min(word.right, right);
      word.bottom = Math.min(word.bottom, bottom);
    }
    return word;
  };

  const wordsIn = (layer: Element): Word[] =>
    [layer, ...layer.querySelectorAll('*')].flatMap((element) => {
      const own = [...element.childNodes].filter((it) => it.nodeType === Node.TEXT_NODE && it.textContent?.trim());
      if (own.length === 0 || element.closest('.hidden-text') || !canBeSeen(element)) return [];
      // Numbers change all the time, but it is still the same text.
      const says = own.map((it) => it.textContent!.trim()).join(' ').replace(/\d+/g, '#').slice(0, 50);
      return own.flatMap((it) => {
        const range = document.createRange();
        range.selectNodeContents(it);
        return [...range.getClientRects()]
          .map(({ left, top, right, bottom }) => cut({ says, left, top, right, bottom }, element))
          .filter((word) => word.right - word.left > 2 && word.bottom - word.top > 2);
      });
    });

  let before = new Set<string>();
  window.setInterval(() => {
    const ui = document.querySelector('#ui');
    if (!ui) return;
    const layers = [...ui.children];
    // A window covers everything below it.
    const newest = [...ui.querySelectorAll(':scope > .screen--dim:not(.is-leaving)')].at(-1);
    const words = layers.slice(newest ? layers.indexOf(newest) : 0).flatMap(wordsIn);
    const edge = ui.getBoundingClientRect();
    const now = new Set<string>();
    words.forEach((a, i) => {
      if (a.left < edge.left - 2 || a.top < edge.top - 2 || a.right > edge.right + 2 || a.bottom > edge.bottom + 2) {
        now.add(`"${a.says}" sticks out of the picture`);
      }
      for (const b of words.slice(i + 1)) {
        const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        const isCrossed = width > 3 && height > 0.3 * Math.min(a.bottom - a.top, b.bottom - b.top);
        if (isCrossed && a.says !== b.says) now.add(`"${a.says}" lies on "${b.says}"`);
      }
    });
    for (const what of now) if (before.has(what)) window.tellCrossedWords(what);
    before = now;
  }, everyMs);
}
