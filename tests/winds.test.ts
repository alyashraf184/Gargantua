import { describe, expect, it } from 'vitest';
import { BODY, STORM, TUMBLER, UPDRAFT } from '../src/config/adventureTuning';
import { learnFrom } from '../src/logic/adventure/learning';
import { isInDanger } from '../src/logic/adventure/peril';
import type { Practice } from '../src/logic/prompts';
import { TICK } from './helpers';
import { startAdventure } from './playground';

const PLANET = 'trappist-1g';
/** Nothing but wind. */
const EMPTY = { creatures: [], phantoms: [], phantomWalls: [], winds: [] };
const start = (changes = {}, stepsDone = 0) => startAdventure(PLANET, { changes: { ...EMPTY, ...changes }, stepsDone });
/** A place in the open, far from every wall. */
const OPEN = 2100;
const FULL_JUMP = { direction: 1, jump: true, holdsJump: true } as const;
const KEEP_GOING = { direction: 1, holdsJump: true } as const;

/** Plays until the first big gust has its full strength. */
function waitForGust({ run, play }: ReturnType<typeof start>): void {
  const { first } = run.adventure.storm!;
  play(first + STORM.warningSeconds + STORM.swellSeconds + 0.1);
  expect(run.winds.stormStrength).toBe(1);
}

/** Jumps to the right, and measures how far that is. */
function jumpFar({ walker, play }: ReturnType<typeof start>): number {
  const fromX = walker.x;
  play(TICK, FULL_JUMP);
  play(0.05, KEEP_GOING);
  while (walker.standingOn === null) play(TICK, KEEP_GOING);
  return walker.x - fromX;
}

describe('big gusts', () => {
  it('come again and again, and always warn first', () => {
    const { run, events, play } = start();
    const { first, every } = run.adventure.storm!;
    const round = STORM.warningSeconds + STORM.hereSeconds + every;
    play(first + round * 3);
    const stages = events.flatMap((it) => (it.kind === 'storm' ? [it.stage] : []));
    expect(stages.slice(0, 6)).toEqual(['warning', 'here', 'quiet', 'warning', 'here', 'quiet']);
    // There is enough time to walk to a good place, and to come back.
    expect(every).toBeGreaterThan(STORM.hereSeconds);
  });

  it('never move somebody who stands still', () => {
    const it = start();
    it.put(OPEN);
    waitForGust(it);
    it.play(2);
    expect(it.walker.x).toBe(OPEN);
  });

  it('carry a jump much farther than usual, but not under a roof', () => {
    const calm = start();
    calm.put(OPEN);
    const usual = jumpFar(calm);

    const windy = start();
    windy.put(OPEN);
    waitForGust(windy);
    expect(jumpFar(windy)).toBeGreaterThan(usual * 1.7);

    const inside = start();
    const [roof] = inside.adventure.roofs;
    inside.put((roof!.from + roof!.to) / 2);
    waitForGust(inside);
    expect(inside.run.winds.at(inside.walker.x, inside.walker.y)).toBe(0);
    expect(inside.run.winds.at(OPEN, inside.terrain.groundY(OPEN))).toBeGreaterThan(200);
  });

  it('can be seen coming by everybody who needs one', () => {
    const { run, put, walker, play } = start();
    const { winds } = run;
    put(OPEN);
    expect(winds.gustFor(walker.x, walker.y)).toBeUndefined();
    play(run.adventure.storm!.first + 0.1);
    expect(winds.gustFor(walker.x, walker.y)).toBe('coming');
    play(STORM.warningSeconds);
    expect(winds.gustFor(walker.x, walker.y)).toBe('here');
    const [roof] = run.adventure.roofs;
    put(roof!.from + 60);
    expect(winds.gustFor(walker.x, walker.y)).toBeUndefined();
  });
});

describe('rising air', () => {
  const [updraft] = start().adventure.updrafts!;

  it('lifts whoever jumps into it nearly to its top, and never higher', () => {
    const { walker, put, play } = start({ storm: undefined });
    put(updraft!.x);
    const floor = walker.y;
    play(4);
    expect(walker.y).toBe(floor);

    play(TICK, { jump: true, holdsJump: true });
    let highest = floor;
    play(8, {}, () => (highest = Math.min(highest, walker.y)));
    expect(highest).toBeGreaterThan(updraft!.top - 2);
    expect(highest).toBeLessThan(updraft!.top + UPDRAFT.fades);
    // It holds you there for as long as you like.
    expect(walker.standingOn).toBeNull();
  });

  it('is imagined, so it carries nobody in Reality View', () => {
    const { walker, put, play } = start({ storm: undefined });
    put(updraft!.x);
    const floor = walker.y;
    play(TICK, { jump: true, holdsJump: true });
    play(2);
    expect(walker.y).toBeLessThan(floor - 200);
    play(3, { isHonest: true });
    expect(walker.y).toBe(floor);
  });

  it('is announced from close by', () => {
    const { run, terrain } = start();
    const floor = terrain.groundY(updraft!.x);
    expect(run.winds.isRisingNear(updraft!.x + updraft!.width / 2 + 60, floor)).toBe(true);
    expect(run.winds.isRisingNear(updraft!.x + 600, floor)).toBe(false);
    expect(run.winds.isRisingNear(updraft!.x, updraft!.top - 20)).toBe(false);
  });
});

describe('the storm of the escape', () => {
  it('blows without a break, and no gust comes on top of it', () => {
    const { run, walker, put, events, play } = start({}, 1);
    put(700);
    run.useMachine();
    expect(run.isEscaping).toBe(true);
    const before = events.length;
    play(20);
    expect(run.winds.at(walker.x, walker.y)).toBe(run.mission.gale);
    expect(events.slice(before).filter(({ kind }) => kind === 'storm')).toEqual([]);
    expect(run.winds.gustFor(walker.x, walker.y)).toBeUndefined();
  });

  it('is over as soon as somebody arrives, and the next gust takes its time', () => {
    const { run, put, play } = start({}, 1);
    run.useMachine();
    play(1);
    const last = run.mission.step;
    if (last?.do !== 'reach') throw new Error('The last step should be a run.');
    put(last.x);
    play(1);
    expect(run.mission.isDone).toBe(true);
    expect(run.winds.gale).toBe(0);
    expect(run.winds.stormStrength).toBe(0);
    expect(run.winds.storm!.left).toBeGreaterThan(4);
  });
});

describe('a tumbler', () => {
  const HOME = { from: 1950, to: 2350 };
  const withTumbler = () => {
    const it = start({ creatures: [{ kind: 'tumbler', roams: HOME }] });
    return { ...it, tumbler: it.run.creatures[0]! };
  };

  it('sits still until a gust comes, rolls to the end of its home, and walks back', () => {
    const { run, tumbler, put, play } = withTumbler();
    const { first, every } = run.adventure.storm!;
    put(5240);
    play(first - 0.5);
    expect(tumbler).toMatchObject({ mood: 'sitting', x: HOME.from, isDangerous: false });

    let farthest = 0;
    let isAlwaysAtHome = true;
    const moods = new Set<string>();
    play(STORM.warningSeconds + STORM.hereSeconds + every, {}, () => {
      farthest = Math.max(farthest, tumbler.x);
      isAlwaysAtHome &&= tumbler.x >= HOME.from && tumbler.x <= HOME.to;
      moods.add(tumbler.mood);
    });
    expect(isAlwaysAtHome).toBe(true);
    expect(farthest).toBeGreaterThan(HOME.to - 40);
    expect([...moods]).toEqual(expect.arrayContaining(['sitting', 'curling', 'rolling', 'trotting']));
    expect(tumbler).toMatchObject({ mood: 'sitting', x: HOME.from });
  });

  it('warns before it can hurt', () => {
    const { run, events, tumbler, put, play } = withTumbler();
    put(5240);
    let seconds = 0;
    let dangerousAt = Infinity;
    let warnedAt = Infinity;
    play(run.adventure.storm!.first + STORM.warningSeconds + STORM.hereSeconds, {}, () => {
      seconds += TICK;
      const last = events.at(-1);
      if (last?.kind === 'creature' && last.what === 'warns') warnedAt = Math.min(warnedAt, seconds);
      if (tumbler.isDangerous) dangerousAt = Math.min(dangerousAt, seconds);
    });
    expect(warnedAt).toBeLessThan(Infinity);
    expect(dangerousAt - warnedAt).toBeGreaterThanOrEqual(TUMBLER.curlSeconds);
  });

  // The gust carries the explorer along, too. Nobody should land right on top of it.
  it.each([80, 120, 160])('rolls below somebody who jumps up when it is %i px away', (distance) => {
    const { tumbler, put, play, walker, kinds } = withTumbler();
    put(HOME.from + 230);
    while (!tumbler.isDangerous || walker.x - tumbler.x > distance) play(TICK);
    play(TICK, { jump: true, holdsJump: true });
    let isAbove = false;
    play(1.2, { holdsJump: true }, () => {
      isAbove ||= Math.abs(tumbler.x - walker.x) < BODY.halfWidth && walker.y < tumbler.y - tumbler.size;
    });
    expect(isAbove).toBe(true);
    expect(kinds()).not.toContain('hurt tumbler');
  });

  it('makes the music nervous while it rolls nearby', () => {
    const { run, tumbler, put, play, walker } = withTumbler();
    put(HOME.from + 220);
    expect(isInDanger(run, walker.x, walker.y)).toBe(false);
    while (!tumbler.isDangerous) play(TICK);
    expect(isInDanger(run, walker.x, walker.y)).toBe(true);
  });

  it('hurts somebody who just stands there', () => {
    const { run, put, play, kinds } = withTumbler();
    put(HOME.from + 220);
    play(run.adventure.storm!.first + STORM.warningSeconds + STORM.hereSeconds);
    expect(kinds()).toContain('hurt tumbler');
  });
});

describe('learning by doing', () => {
  const NEW: Practice = {
    walked: true,
    jumped: true,
    usedReality: true,
    usedPulse: false,
    usedJetpack: false,
    rodeGust: false,
    rodeRisingAir: false,
    dived: false,
    leaped: false,
    glided: false,
    steppedIntoDream: false,
    tookShard: false,
    tookItem: false,
    scanned: false,
    hadTea: false,
    floated: false,
  };

  it('notices the first ride on a gust, but not an ordinary jump', () => {
    const it = start();
    const practice = { ...NEW };
    it.put(OPEN);
    it.play(TICK, FULL_JUMP);
    it.play(0.2, KEEP_GOING, () => learnFrom(it.run, it.walker, false, practice));
    expect(practice.rodeGust).toBe(false);
    waitForGust(it);
    it.play(TICK, FULL_JUMP);
    it.play(0.2, KEEP_GOING, () => learnFrom(it.run, it.walker, false, practice));
    expect(practice).toEqual({ ...NEW, rodeGust: true });
  });

  it('notices rising air, but only when it really carries somebody', () => {
    const it = start({ storm: undefined });
    const practice = { ...NEW };
    it.put(it.adventure.updrafts![0]!.x);
    it.play(TICK, { jump: true, holdsJump: true });
    learnFrom(it.run, it.walker, true, practice);
    expect(practice.rodeRisingAir).toBe(false);
    learnFrom(it.run, it.walker, false, practice);
    expect(practice).toEqual({ ...NEW, rodeRisingAir: true });
  });

  it('notices the first pulse', () => {
    const it = start();
    const practice = { ...NEW };
    it.play(TICK, { pulse: true });
    learnFrom(it.run, it.walker, false, practice);
    expect(practice).toEqual({ ...NEW, usedPulse: true });
  });
});
