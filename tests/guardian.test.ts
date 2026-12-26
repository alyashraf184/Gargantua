import { describe, expect, it } from 'vitest';
import { ENERGY, GUARDIAN, HEARTS } from '../src/config/adventureTuning';
import type { GuardianMove } from '../src/data/adventure';
import type { GuardianMood } from '../src/logic/adventure/guardian';
import { gearOf } from '../src/logic/adventure/gear';
import { isInDanger, perilAt } from '../src/logic/adventure/peril';
import { TICK } from './helpers';
import { startAdventure } from './playground';

const LAKE = { from: 2380, to: 3180 };

/** The turtle on the lake, with whatever it should do in its rounds. */
function meet(rounds: GuardianMove[][] = [['slam']], stepsDone = 2) {
  const game = startAdventure('trappist-1h', {
    stepsDone,
    changes: {
      shards: [],
      creatures: [],
      geysers: [],
      guardian: { look: 'turtle', name: 'Test turtle', arena: LAKE, home: 2560, rounds },
    },
  });
  const guardian = game.run.guardian!;
  /** Plays until the guardian is in this mood, or gives up. */
  const until = (mood: GuardianMood, keys = {}, look?: () => void): void => {
    for (let t = 0; t < 30 && guardian.mood !== mood; t += TICK) game.play(TICK, keys, look);
    expect(guardian.mood).toBe(mood);
  };
  const news = (): string[] => game.events.flatMap((it) => (it.kind === 'guardian' ? [it.what] : []));
  /** Nothing can hurt for a while, to look at something else in peace. */
  const protect = (): void => game.run.vitals.protect(1000);
  return { ...game, guardian, until, news, protect };
}

describe('a guardian', () => {
  it('sleeps until the mission has come that far, and somebody is close', () => {
    const early = meet([['slam']], 1);
    early.put(2700);
    early.play(20);
    expect(early.guardian.mood).toBe('asleep');
    expect(early.news()).toEqual([]);

    const { guardian, put, play, news } = meet();
    put(3170);
    play(5);
    expect(guardian.mood).toBe('asleep');
    put(2900);
    play(TICK);
    expect(news()).toEqual(['wakes']);
    expect(guardian.isAwake).toBe(true);
  });

  it('warns, leaps to where you were, and sends out two waves', () => {
    const { guardian, walker, put, until, news, protect } = meet();
    put(2900);
    protect();
    until('leaping');
    expect(news()).toEqual(['wakes', 'warns', 'leaps']);
    until('waiting', { direction: 1 });
    expect(guardian.x).toBeCloseTo(2900, -1);
    expect(walker.x).toBeGreaterThan(guardian.x + GUARDIAN.halfWidth);
    expect(guardian.waves.map(({ direction }) => direction)).toEqual([-1, 1]);
    expect(news().at(-1)).toBe('lands');
  });

  it('hurts whoever stands still, and whoever is caught by a wave', () => {
    const under = meet();
    under.put(2900);
    under.until('waiting');
    under.until('dizzy');
    expect(under.kinds()).toContain('hurt guardian');

    const beside = meet();
    beside.put(2900);
    beside.until('leaping');
    beside.put(3060);
    beside.until('dizzy');
    beside.play(1);
    expect(beside.kinds()).toContain('hurt guardian');
  });

  it('sends waves that can be jumped over', () => {
    const { guardian, walker, put, play, until, kinds } = meet();
    put(2900);
    until('leaping');
    put(3070);
    until('waiting');
    const isClose = (): boolean => guardian.waves.some(({ x }) => x < walker.x && walker.x - x < 60);
    let hasJumped = false;
    play(1.6, {}, () => {
      if (hasJumped || !isClose()) return;
      hasJumped = true;
      play(TICK, { jump: true, holdsJump: true });
      play(1, { holdsJump: true });
    });
    expect(hasJumped).toBe(true);
    expect(kinds()).not.toContain('hurt guardian');
  });

  it('only listens to a pulse while it is dizzy, and only from close by', () => {
    const { guardian, run, put, play, until, protect, events } = meet([['slam'], ['slam']]);
    protect();
    put(2900);
    until('crouching');
    play(TICK, { pulse: true });
    expect(guardian.calmed).toBe(0);
    until('dizzy');
    put(guardian.x > 2700 ? 2400 : 3170);
    run.vitals.energy = ENERGY.full;
    play(TICK, { pulse: true });
    expect(guardian.calmed).toBe(0);
    play(0.5);
    put(guardian.x + 100);
    play(TICK, { pulse: true });
    play(TICK);
    expect(guardian.calmed).toBe(1);
    expect(events.filter(({ kind }) => kind === 'pulse').at(-1)).toEqual({ kind: 'pulse', stunned: 1 });
    expect(guardian.mood).toBe('startled');
  });

  it('starts the same round again if nobody sends a pulse', () => {
    const { guardian, put, until, protect, news } = meet([['slam', 'slam'], ['slam']]);
    protect();
    put(2900);
    until('dizzy');
    expect(news().filter((it) => it === 'leaps')).toHaveLength(2);
    until('waiting');
    until('dizzy');
    expect(news().filter((it) => it === 'leaps')).toHaveLength(4);
    expect(guardian.calmed).toBe(0);
  });

  it('is a friend after all rounds, and the mission goes on', () => {
    const { guardian, run, put, play, until, protect, kinds, news } = meet([['slam'], ['slam', 'slam'], ['rain', 'slam']]);
    protect();
    put(2900);
    for (let round = 0; round < 3; round++) {
      until('dizzy');
      put(guardian.x + 60);
      run.vitals.energy = ENERGY.full;
      play(TICK, { pulse: true });
      play(TICK);
    }
    expect(guardian.mood).toBe('calm');
    expect(news().filter((it) => it === 'calmer')).toHaveLength(2);
    expect(news().at(-1)).toBe('calm');
    expect(run.mission.isDone).toBe(true);
    expect(kinds()).toContain('mission');
    // From now on it is only big.
    run.vitals.hearts = HEARTS.atStart;
    play(20);
    run.restart();
    play(1);
    expect(guardian.mood).toBe('calm');
    expect(run.vitals.hearts).toBe(HEARTS.atStart);
  });

  it('stays a friend on the next visit', () => {
    expect(meet([['slam']], 3).guardian.mood).toBe('calm');
  });

  it('never leaves its place, and waits for you while you are away', () => {
    const { guardian, walker, put, play, until, protect } = meet([['slam', 'slam', 'charge', 'dive']]);
    protect();
    put(2900);
    let t = 0;
    until('dizzy', {}, () => {
      t += TICK;
      put(2780 + Math.sin(t * 1.7) * 390);
      expect(guardian.x).toBeGreaterThanOrEqual(LAKE.from + GUARDIAN.halfWidth - 1);
      expect(guardian.x).toBeLessThanOrEqual(LAKE.to - GUARDIAN.halfWidth + 1);
    });
    until('waiting');
    put(1300);
    play(15);
    expect(guardian.mood).toBe('waiting');
    expect(walker.x).toBe(1300);
  });

  it('falls asleep when you wake up elsewhere, but remembers your pulses', () => {
    const { guardian, run, put, play, until, protect } = meet([['slam'], ['slam']]);
    protect();
    put(2900);
    until('dizzy');
    put(guardian.x);
    play(TICK, { pulse: true });
    play(TICK);
    run.restart();
    expect(guardian.mood).toBe('asleep');
    expect(guardian.x).toBe(2560);
    expect(guardian.calmed).toBe(1);
  });

  it('comes up below you after a dive, but gives you time to step aside', () => {
    const { guardian, walker, put, until, news, kinds } = meet([['dive']]);
    put(2950);
    until('shaking');
    expect(Math.abs(guardian.x - walker.x)).toBeLessThan(15);
    expect(guardian.isOut).toBe(false);
    until('bursting', { direction: -1 });
    until('waiting', { direction: -1 });
    expect(news()).toEqual(['wakes', 'warns', 'warns', 'leaps', 'lands']);
    expect(kinds()).not.toContain('hurt guardian');
  });

  it('lets rocks fall after a roar, in its own place only', () => {
    const { put, until, events, protect } = meet([['rain']]);
    protect();
    put(2900);
    until('roaring');
    until('dizzy');
    const rocks = events.flatMap((it) => (it.kind === 'impact' ? [it.x] : []));
    expect(rocks.length).toBeGreaterThan(2);
    expect(rocks.every((x) => x >= LAKE.from && x <= LAKE.to)).toBe(true);
  });

  it('runs through its whole place in a charge, and can be jumped over', () => {
    const { guardian, walker, put, play, until, kinds } = meet([['charge']]);
    put(2900);
    until('charging');
    let hasJumped = false;
    until('waiting', {}, () => {
      if (hasJumped || Math.abs(guardian.x - walker.x) > 200) return;
      hasJumped = true;
      play(TICK, { jump: true, holdsJump: true });
      play(1.1, { holdsJump: true });
    });
    expect(hasJumped).toBe(true);
    expect(guardian.x).toBeGreaterThan(3000);
    expect(kinds()).not.toContain('hurt guardian');
  });

  it('cannot hurt anybody in Reality View', () => {
    const { put, play, run, kinds } = meet([['slam', 'dive', 'charge', 'rain']]);
    put(2900);
    for (let i = 0; i < 40; i++) {
      run.vitals.energy = ENERGY.full;
      play(1, { isHonest: true });
    }
    expect(kinds().filter((it) => it.startsWith('hurt'))).toEqual([]);
  });

  it('is announced by a hint and by the music', () => {
    const { run, put, until, play, guardian } = meet([['slam'], ['slam']]);
    const peril = (): string | undefined => perilAt(run, 2900, 985);
    expect(peril()).toBeUndefined();
    expect(isInDanger(run, 2900, 985)).toBe(false);
    put(2900);
    run.vitals.protect(1000);
    until('waiting');
    expect(peril()).toBe('guardian');
    expect(isInDanger(run, 2900, 985)).toBe(true);
    until('dizzy');
    expect(peril()).toBe('dizzy-guardian');
    put(guardian.x);
    play(TICK, { pulse: true });
    play(TICK);
    // Whoever has done it once knows how it works.
    expect(peril()).toBeUndefined();
    expect(isInDanger(run, 2900, 985)).toBe(true);
  });
});

it('the worm on 55 Cancri e only comes when the pump is running', () => {
  const { run, put, play } = startAdventure('55-cancri-e', { gear: gearOf(new Set(['heat-shield'])) });
  put(900);
  play(10);
  expect(run.guardian?.mood).toBe('asleep');
});
