import { describe, expect, it } from 'vitest';
import { BROKEN_SAVE_KEY, parseSave, SAVE_KEY, SAVE_VERSION, SaveStore } from '../src/logic/save';
import type { TextStorage } from '../src/logic/storage';

/** A pretend localStorage, so tests never touch a real browser. */
class FakeStorage implements TextStorage {
  readonly texts = new Map<string, string>();
  getItem(key: string): string | null {
    return this.texts.get(key) ?? null;
  }
  setItem(key: string, text: string): void {
    this.texts.set(key, text);
  }
  removeItem(key: string): void {
    this.texts.delete(key);
  }
}

/** A browser that refuses everything, like some private windows do. */
const angryStorage: TextStorage = {
  getItem: () => {
    throw new Error('not allowed');
  },
  setItem: () => {
    throw new Error('not allowed');
  },
  removeItem: () => {
    throw new Error('not allowed');
  },
};

function storageWith(text: string): FakeStorage {
  const storage = new FakeStorage();
  storage.setItem(SAVE_KEY, text);
  return storage;
}

describe('saving and loading', () => {
  it('has nothing to continue on the first visit', () => {
    const save = new SaveStore(new FakeStorage());
    expect(save.loadStatus).toBe('none');
    expect(save.exists).toBe(false);
  });

  it('keeps scans and the ending after a page refresh', () => {
    const storage = new FakeStorage();
    const before = new SaveStore(storage);
    before.startNewGame();
    before.addScan('a');
    before.addScan('b');
    before.markEndingSeen();

    const after = new SaveStore(storage);
    expect(after.loadStatus).toBe('ok');
    expect(after.exists).toBe(true);
    expect([...after.scans]).toEqual(['a', 'b']);
    expect(after.endingSeen).toBe(true);
  });

  it('can be continued right after starting, before any scan', () => {
    const storage = new FakeStorage();
    new SaveStore(storage).startNewGame();
    expect(new SaveStore(storage).exists).toBe(true);
  });

  it('forgets everything on a new game or an erase', () => {
    const storage = new FakeStorage();
    const save = new SaveStore(storage);
    save.startNewGame();
    save.addScan('a');
    save.startNewGame();
    expect(save.scans.size).toBe(0);
    save.erase();
    expect(save.exists).toBe(false);
    expect(new SaveStore(storage).loadStatus).toBe('none');
  });

  it('can be continued if a scan is made right after an erase', () => {
    const save = new SaveStore(new FakeStorage());
    save.erase();
    save.addScan('a');
    expect(save.exists).toBe(true);
  });

  it('writes a version number', () => {
    const storage = new FakeStorage();
    new SaveStore(storage).startNewGame();
    expect(JSON.parse(storage.getItem(SAVE_KEY) ?? '')).toMatchObject({ version: SAVE_VERSION });
  });
});

describe('damaged saves', () => {
  const good = { version: SAVE_VERSION, scans: ['a'], endingSeen: false };
  const damaged: [string, string][] = [
    ['empty text', ''],
    ['text cut in half', JSON.stringify(good).slice(0, 20)],
    ['not an object', '42'],
    ['nothing at all', 'null'],
    ['a list', '[1, 2]'],
    ['a missing version', JSON.stringify({ ...good, version: undefined })],
    ['a version from the future', JSON.stringify({ ...good, version: SAVE_VERSION + 1 })],
    ['scans that are not a list', JSON.stringify({ ...good, scans: 'a' })],
    ['scans that are not text', JSON.stringify({ ...good, scans: [1] })],
    ['stones that are not a list', JSON.stringify({ ...good, stones: 'a' })],
    ['stones that are not text', JSON.stringify({ ...good, stones: [1] })],
    ['a wrong ending value', JSON.stringify({ ...good, endingSeen: 'yes' })],
  ];

  it.each(damaged)('does not crash on %s, and puts it aside', (_name, text) => {
    const storage = storageWith(text);
    const save = new SaveStore(storage);
    expect(save.loadStatus).toBe('broken');
    expect(save.exists).toBe(false);
    expect(storage.getItem(BROKEN_SAVE_KEY)).toBe(text);

    save.startNewGame();
    save.addScan('b');
    expect([...new SaveStore(storage).scans]).toEqual(['b']);
  });

  it('reads a save from before the stones could sing', () => {
    const save = new SaveStore(storageWith(JSON.stringify(good)));
    expect(save.loadStatus).not.toBe('broken');
    expect([...save.scans]).toEqual(['a']);
    expect(save.stones.size).toBe(0);
  });

  it('remembers which stones are awake, until a new game', () => {
    const storage = storageWith(JSON.stringify(good));
    new SaveStore(storage).wakeStone('x/stone-1');
    const again = new SaveStore(storage);
    expect([...again.stones]).toEqual(['x/stone-1']);
    again.startNewGame();
    expect(new SaveStore(storage).stones.size).toBe(0);
  });

  it('counts a repeated scan once', () => {
    expect(parseSave(JSON.stringify({ ...good, scans: ['a', 'a'] }))?.scans).toEqual(['a']);
  });
});

describe('browsers that refuse to store anything', () => {
  it.each([
    ['throws errors', angryStorage],
    ['has no storage', null],
  ])('still plays when the browser %s', (_name, storage) => {
    const save = new SaveStore(storage);
    save.startNewGame();
    save.addScan('a');
    expect(save.scans.has('a')).toBe(true);
    expect(save.isStoring).toBe(false);
  });
});
