import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import { PLANETS } from '../src/data/planets';
import { stepId } from '../src/logic/adventure/saved';
import { HAT_ID } from '../src/data/camps';
import { warningBeforeErasing } from '../src/logic/losses';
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

/** A browser with no room left. What is there can only be replaced by something shorter. */
class FullStorage extends FakeStorage {
  isFull = false;
  override setItem(key: string, text: string): void {
    const { length } = this.getItem(key) ?? '';
    if (this.isFull && text.length > length) throw new Error('full');
    super.setItem(key, text);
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
    ['no scans at all', JSON.stringify({ ...good, scans: undefined })],
    ['shards that are not text', JSON.stringify({ ...good, shards: [1] })],
    ['steps that are not a list', JSON.stringify({ ...good, steps: {} })],
    ['a wrong value for the open ending', JSON.stringify({ ...good, endingOpen: 1 })],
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

  it('remembers shards, mission steps and upgrades, until a new game', () => {
    const storage = storageWith(JSON.stringify(good));
    const save = new SaveStore(storage);
    save.addShard('x/shard-1');
    save.finishStep('x/step-1');
    save.buildUpgrade('jetpack');
    const again = new SaveStore(storage);
    expect([...again.shards]).toEqual(['x/shard-1']);
    expect([...again.steps]).toEqual(['x/step-1']);
    expect([...again.upgrades]).toEqual(['jetpack']);
    expect([...again.scans]).toEqual(['a']);
    again.startNewGame();
    expect(again.shards.size + again.steps.size + again.upgrades.size).toBe(0);
  });

  it('keeps the ending open for everybody who had earned it in version 1', () => {
    const scans = Array.from({ length: 15 }, (_, i) => `scan-${i}`);
    const open = (changes: object): boolean | undefined =>
      parseSave(JSON.stringify({ ...good, ...changes }))?.endingOpen;
    expect(open({ scans })).toBe(true);
    expect(open({ scans: scans.slice(1) })).toBe(false);
    expect(open({ endingSeen: true })).toBe(true);
    // A new save says it itself. There, 15 scans are only a part of all of them.
    expect(open({ scans, endingOpen: false })).toBe(false);
  });

  it('merges what two open tabs have found', () => {
    const storage = new FakeStorage();
    const [one, two] = [new SaveStore(storage), new SaveStore(storage)];
    one.startNewGame();
    one.addShard('a');
    two.finishStep('b');
    const after = new SaveStore(storage);
    expect([...after.shards, ...after.steps]).toEqual(['a', 'b']);
  });

  it('merges two tabs with an old save that has no name for its game', () => {
    const storage = storageWith(JSON.stringify(good));
    const [one, two] = [new SaveStore(storage), new SaveStore(storage)];
    one.addScan('b');
    two.addScan('c');
    expect(new SaveStore(storage).scans).toEqual(new Set(['a', 'b', 'c']));
  });

  it('keeps a good save with a strange name for its game', () => {
    expect(parseSave(JSON.stringify({ ...good, game: 7 }))).toMatchObject({ game: '', scans: ['a'] });
  });

  it.each([
    ['with a name', undefined],
    ['from before games had names', JSON.stringify(good)],
  ])('does not let a second tab bring back an old game %s', (_name, oldSave) => {
    const storage = oldSave ? storageWith(oldSave) : new FakeStorage();
    const one = new SaveStore(storage);
    one.addScan('old');
    one.buildUpgrade('jetpack');
    const two = new SaveStore(storage);
    two.startNewGame();
    two.addScan('new');

    one.addScan('late');
    const after = new SaveStore(storage);
    expect(after.scans).toEqual(new Set(['new', 'late']));
    expect(after.upgrades.size).toBe(0);
    // Now both tabs play the new game together.
    expect(one.scans).toEqual(after.scans);
    two.addScan('later');
    expect(two.scans).toEqual(new Set(['new', 'late', 'later']));
  });

  it('notices a game that was started in another tab', () => {
    const storage = new FakeStorage();
    const [one, two] = [new SaveStore(storage), new SaveStore(storage)];
    one.startNewGame();
    one.addScan('a');
    expect(two.exists).toBe(false);
    two.catchUp();
    expect(two.exists).toBe(true);
    expect([...two.scans]).toEqual(['a']);
  });

  it('counts a repeated scan once', () => {
    expect(parseSave(JSON.stringify({ ...good, scans: ['a', 'a'] }))?.scans).toEqual(['a']);
  });
});

describe('a browser without any room left', () => {
  it('never throws away a save that it cannot read and cannot copy', () => {
    const storage = new FullStorage();
    const text = '{"version": 99, "scans": ["precious"]}';
    storage.setItem(SAVE_KEY, text);
    storage.isFull = true;

    const save = new SaveStore(storage);
    expect(save.loadStatus).toBe('broken');
    expect(storage.getItem(SAVE_KEY)).toBe(text);
    save.startNewGame();
    save.addScan('a');
    expect(save.isStoring).toBe(false);
    save.erase();
    expect(storage.getItem(SAVE_KEY)).toBe(text);

    // As soon as there is room again, everything works.
    storage.isFull = false;
    save.addScan('b');
    expect(save.isStoring).toBe(true);
    expect(storage.getItem(BROKEN_SAVE_KEY)).toBe(text);
    expect([...new SaveStore(storage).scans]).toEqual(['b']);
  });

  it('does not fall back to the old game when the new one cannot be written', () => {
    const storage = new FullStorage();
    const save = new SaveStore(storage);
    save.addScan('old');
    storage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, scans: ['old'], endingSeen: false }));
    storage.isFull = true;
    save.startNewGame();
    save.addScan('new');
    expect([...save.scans]).toEqual(['new']);
    expect(save.isStoring).toBe(false);
  });
});

describe('the warning before a save is erased', () => {
  const [first] = PLANETS;
  const save = (): SaveStore => new SaveStore(new FakeStorage());

  it('names everything that will be gone, and counts right', () => {
    const full = save();
    for (const target of first.targets.slice(0, 2)) full.addScan(target.id);
    const mission = adventureOf(first.id)?.mission;
    mission?.steps.forEach((_, index) => full.finishStep(stepId(first.id, index)));
    full.buildUpgrade('jetpack');
    full.wakeStone(`${first.id}/stone-1`);
    full.markEndingSeen();
    const text = warningBeforeErasing(PLANETS, full);
    expect(text).toMatch(/^You will lose 2 of 45 discoveries, /);
    expect(text).toContain('1 finished mission, 1 upgrade, 1 singing stone and the way to the ending.');
  });

  it('counts shards and leaves out what is not there', () => {
    const some = save();
    some.addShard(`${first.id}/shard-1`);
    expect(warningBeforeErasing(PLANETS, some)).toBe('You will lose 1 shard. There is no way back.');
    some.addScan(first.targets[0].id);
    expect(warningBeforeErasing(PLANETS, some)).toBe(
      'You will lose 1 of 45 discoveries and 1 shard. There is no way back.',
    );
    some.finishStep(HAT_ID);
    expect(warningBeforeErasing(PLANETS, some)).toContain('1 shard and 1 thing that belongs to Lima.');
    expect(warningBeforeErasing(PLANETS, save())).toContain('not much to lose');
  });
});

describe('browsers that refuse to store anything', () => {
  it.each([
    ['throws errors', angryStorage],
    ['has no storage', null],
  ])('still plays when the browser %s', (_name, storage) => {
    const save = new SaveStore(storage);
    // The title screen can say so before anything was played.
    expect(save.isStoring).toBe(false);
    save.startNewGame();
    save.addScan('a');
    expect(save.scans.has('a')).toBe(true);
    expect(save.isStoring).toBe(false);
  });
});
