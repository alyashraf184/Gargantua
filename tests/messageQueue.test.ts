import { describe, expect, it } from 'vitest';
import { BREATH_SECONDS, MessageQueue, type Message, type Scene, type Speaker } from '../src/logic/messageQueue';

const QUIET: Scene = { isInDanger: false, hasHandyHint: false, isBigMoment: false, isSkyMoment: false };
const DANGER: Scene = { ...QUIET, isInDanger: true };

/** A queue, and everything that is on the screen right now. */
function setUp() {
  const queue = new MessageQueue();
  const screen = new Set<string>();
  const add = (from: Speaker, text: string, more: Partial<Message> = {}): void =>
    queue.add({
      from,
      seconds: 4,
      patience: 20,
      show: () => screen.add(text),
      hide: () => screen.delete(text),
      ...more,
    });
  return { queue, add, shown: () => [...screen] };
}

describe('messages', () => {
  it('take turns, with a short breath in between', () => {
    const { queue, add, shown } = setUp();
    add('thought', 'Pretty.');
    add('find', 'A crystal');
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['A crystal']);
    queue.update(4, QUIET);
    expect(shown()).toEqual([]);
    queue.update(BREATH_SECONDS, QUIET);
    expect(shown()).toEqual(['Pretty.']);
  });

  it('keep the world peaceful from the moment of a find until somebody has read about it', () => {
    const { queue, add, shown } = setUp();
    expect(queue.isWorthReading).toBe(false);
    add('find', 'A crystal', { isAnswer: true });
    // A danger from before may still hold it back. But nothing new may begin.
    queue.update(0.1, DANGER);
    expect(shown()).toEqual([]);
    expect(queue.isWorthReading).toBe(true);
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['A crystal']);
    expect(queue.isWorthReading).toBe(true);
    queue.update(4, QUIET);
    expect(queue.isWorthReading).toBe(false);
  });

  it('let Lima wait until somebody has read about a find, but not if she answers a mission', () => {
    const { queue, add, shown } = setUp();
    add('lima', 'Hello?');
    add('find', 'A crystal');
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['A crystal']);
    add('lima', 'Hello! You fixed it!', { isUrgent: true });
    queue.update(0.1, QUIET);
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['Hello! You fixed it!']);
  });

  it('are over sooner for somebody who reads fast, but only the one that is on the screen', () => {
    const { queue, add, shown } = setUp();
    add('lima', 'Hello?');
    queue.hurry('lima', 60);
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['Hello?']);
    queue.hurry('radio', 60);
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['Hello?']);
    queue.hurry('lima', 60);
    queue.update(0.1, QUIET);
    expect(shown()).toEqual([]);
  });

  it('are never two at once, whatever happens', () => {
    const { queue, add, shown } = setUp();
    const speakers = ['notice', 'find', 'radio', 'thought'] as const;
    for (let i = 0; i < 4000; i++) {
      if (i % 7 === 0) add(speakers[(i * 5) % 4], `${i}`, { isUrgent: i % 11 === 0 });
      queue.update(0.1, { ...QUIET, isInDanger: i % 90 > 70, hasHandyHint: i % 50 > 40 });
      expect(shown().length).toBeLessThanOrEqual(1);
      expect(queue.isShowing).toBe(shown().length === 1);
    }
  });

  it('wait while the sky shows something big, but never the answer to what the player has just done', () => {
    const { queue, add, shown } = setUp();
    const SKY: Scene = { ...QUIET, isSkyMoment: true };
    add('thought', 'Pretty.');
    add('find', 'A crystal', { isAnswer: true });
    queue.update(0.1, SKY);
    expect(shown()).toEqual(['A crystal']);
    queue.update(4, SKY);
    queue.update(BREATH_SECONDS, SKY);
    expect(shown()).toEqual([]);
    queue.update(0.1, QUIET);
    expect(shown()).toEqual(['Pretty.']);
  });

  it.each(['isInDanger', 'hasHandyHint', 'isBigMoment', 'isSkyMoment'] as const)('wait while %s', (reason) => {
    const { queue, add, shown } = setUp();
    add('radio', 'Hello!');
    queue.update(1, { ...QUIET, [reason]: true });
    expect(shown()).toEqual([]);
    queue.update(1, QUIET);
    expect(shown()).toEqual(['Hello!']);
  });

  it('come back after an interruption, but only if nobody could read them', () => {
    const { queue, add, shown } = setUp();
    const again: boolean[] = [];
    add('radio', 'Hello!', { show: (isAgain) => again.push(isAgain) });
    queue.update(0.1, QUIET);
    queue.update(1, QUIET);
    queue.update(0.1, DANGER);
    expect(queue.isShowing).toBe(false);
    queue.update(1, QUIET);
    expect(again).toEqual([false, true]);
    queue.update(3, QUIET);
    queue.update(0.1, DANGER);
    expect(queue.isEmpty).toBe(true);
    expect(shown()).toEqual([]);
  });

  it('about the danger itself do not wait, and push others aside', () => {
    const { queue, add, shown } = setUp();
    add('find', 'A crystal');
    queue.update(0.1, QUIET);
    add('radio', 'Run!', { isUrgent: true });
    queue.update(0.1, DANGER);
    expect(shown()).toEqual(['Run!']);
  });

  it('are dropped when they are old news', () => {
    const { queue, add } = setUp();
    add('thought', 'Pretty.', { patience: 2 });
    queue.update(3, DANGER);
    expect(queue.isEmpty).toBe(true);
  });

  it('replace older ones of the same speaker', () => {
    const { queue, add, shown } = setUp();
    add('radio', 'Find three.');
    queue.update(0.1, QUIET);
    add('radio', 'You have them all!');
    expect(shown()).toEqual([]);
    queue.update(BREATH_SECONDS, QUIET);
    expect(shown()).toEqual(['You have them all!']);
  });

  it('stand still while a window is open', () => {
    const { queue, add, shown } = setUp();
    add('radio', 'Hello!');
    queue.update(0.1, QUIET);
    for (let i = 0; i < 1000; i++) queue.update(0, QUIET);
    expect(shown()).toEqual(['Hello!']);
  });
});
