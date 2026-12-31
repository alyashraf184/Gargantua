import { describe, expect, it } from 'vitest';
import { JET, PULSE, RIDE, TRAMPOLINE } from '../src/config/adventureTuning';
import { adventureOf } from '../src/data/adventures';
import { planetById, PLANETS } from '../src/data/planets';
import { Crawler } from '../src/logic/adventure/crawler';
import { Moth } from '../src/logic/adventure/moth';
import { shardsEarned } from '../src/logic/adventure/purse';
import { chainShardId, shardsFound } from '../src/logic/adventure/saved';
import { startAdventure } from './playground';

const ID = 'trappist-1e';
const ROAMS = { from: 3330, to: 3560 };
const LONG = 600;

/** One dizzy crawler and one dizzy moth, and nothing else that could get in the way. */
function start(changes = {}) {
  const game = startAdventure(ID, {
    changes: {
      hasToys: true,
      creatures: [{ kind: 'crawler', roams: ROAMS }, { kind: 'moth', x: 3445, y: 560 }],
      flares: undefined,
      winds: [],
      shards: [],
      ...changes,
    },
  });
  const [crawler, moth] = game.run.creatures as [Crawler, Moth];
  const ground = (x: number): number => game.terrain.groundY(x);
  /** The crawler has to be out of the ground before a pulse can reach it. */
  const daze = (seconds = PULSE.stunSeconds): void => {
    crawler.mood = 'tired';
    crawler.y = ground(crawler.x) - crawler.size * 0.6;
    crawler.stun(game.terrain, seconds);
  };
  /** Lets the explorer fall from somewhere. */
  const drop = (x: number, above = 120): void => {
    game.put(x, ground(x) - above);
    game.walker.standingOn = null;
  };
  const toys = (): string[] => game.events.flatMap((it) => (it.kind === 'toy' ? [`${it.what} ${it.chain}`] : []));
  return { ...game, crawler, moth, ground, daze, drop, toys };
}

describe('a dizzy crawler', () => {
  it('throws you up as high as promised', () => {
    const { crawler, daze, drop, play, walker, toys } = start();
    daze();
    drop(crawler.middle);
    let bouncedAt: number | undefined;
    let highest = Infinity;
    play(1.4, {}, () => {
      if (toys().length > 0) bouncedAt ??= walker.y;
      if (bouncedAt !== undefined) highest = Math.min(highest, walker.y);
    });
    expect(toys()[0]).toBe('bounce 1');
    expect(bouncedAt! - highest).toBeGreaterThan(TRAMPOLINE.lowest - 6);
    expect(bouncedAt! - highest).toBeLessThan(TRAMPOLINE.lowest + 6);
  });

  it('is no trampoline while it is awake, in Reality View, or if you walk into it', () => {
    const awake = start();
    awake.drop(awake.crawler.middle);
    awake.play(0.8);
    expect(awake.toys()).toEqual([]);

    const honest = start();
    honest.daze();
    honest.drop(honest.crawler.middle);
    honest.play(0.8, { isHonest: true });
    expect(honest.toys()).toEqual([]);

    const walking = start();
    walking.daze();
    walking.put(walking.crawler.middle - 120);
    walking.play(1.2, { direction: 1 });
    expect(walking.toys()).toEqual([]);
  });

  it('slips away from your boots, but never out of its stretch', () => {
    for (const side of [-1, 1]) {
      const { crawler, daze, drop, play } = start();
      daze();
      const before = crawler.x;
      drop(crawler.middle + side * 20);
      play(1.3);
      expect(Math.sign(crawler.x - before)).toBe(-side);
      crawler.bounce(-side * LONG);
      play(1.3, {}, () => {
        expect(crawler.x).toBeGreaterThanOrEqual(ROAMS.from);
        expect(crawler.x).toBeLessThanOrEqual(ROAMS.to);
      });
    }
  });

  it('can be hit again and again by somebody who aims, and the fifth time wins a prize', () => {
    const { crawler, daze, drop, play, walker, toys } = start();
    daze();
    drop(crawler.middle);
    for (let i = 0; i < 200 && !toys().includes('prize 5'); i++) {
      const way = crawler.middle - walker.x;
      play(0.05, { direction: Math.abs(way) < 12 ? 0 : way < 0 ? -1 : 1 });
    }
    expect(toys().slice(0, 6)).toEqual(['bounce 1', 'bounce 2', 'bounce 3', 'bounce 4', 'bounce 5', 'prize 5']);
  });

  it('is missed by somebody who does not aim, and then the chain is over', () => {
    const { crawler, daze, drop, play, run, toys } = start();
    daze();
    drop(crawler.middle + 30);
    play(12);
    expect(toys()).not.toContain('prize 5');
    expect(run.toys?.chain).toBe(0);
  });
});

describe('a dizzy moth', () => {
  const mounted = () => {
    const game = start();
    game.moth.stun(game.terrain, PULSE.stunSeconds);
    game.play(1);
    game.drop(game.moth.x);
    game.play(0.9);
    expect(game.toys()).toEqual(['ride 1']);
    return game;
  };

  it('carries you away and lets you go after a while', () => {
    const { run, walker, moth, play, terrain } = mounted();
    const from = walker.x;
    play(1.2, { direction: 1 }, () => {
      expect(walker.y).toBeLessThanOrEqual(terrain.groundY(walker.x) - RIDE.aboveGround + 0.01);
      expect(walker.y).toBeGreaterThanOrEqual(JET.ceiling);
    });
    expect(run.toys?.isRiding).toBe(true);
    expect(Math.hypot(moth.x - walker.x, moth.y - walker.y)).toBeLessThan(20);
    expect(walker.x - from).toBeGreaterThan(200);
    play(RIDE.seconds, { direction: 1 });
    expect(run.toys?.isRiding).toBe(false);
    expect(moth.mood).toBe('returning');
    play(2);
    expect(walker.standingOn).not.toBeNull();
  });

  it('can be left with a jump, a bump or a look at the truth', () => {
    const jump = mounted();
    jump.play(0.5);
    jump.play(0.005, { jump: true, holdsJump: true });
    expect(jump.run.toys?.isRiding).toBe(false);
    expect(jump.walker.vy).toBeLessThan(-300);

    const truth = mounted();
    truth.play(0.1, { isHonest: true });
    expect(truth.run.toys?.isRiding).toBe(false);

    const bump = mounted();
    bump.play(0.4);
    Object.assign(bump.crawler, { mood: 'leaping', x: bump.walker.x, y: bump.walker.y - 20 });
    bump.play(0.05);
    expect(bump.kinds()).toContain('hurt crawler');
    expect(bump.run.toys?.isRiding).toBe(false);

    const again = mounted();
    again.run.restart();
    expect(again.run.toys?.isRiding).toBe(false);
    expect(again.moth.mood).toBe('circling');
  });

  it('does not mind a pulse from the one it carries', () => {
    const { run, moth, play } = mounted();
    play(0.01, { pulse: true });
    expect(moth.mood).toBe('carrying');
    expect(run.toys?.isRiding).toBe(true);
  });

  it('follows a bounce in the same chain', () => {
    const { crawler, moth, daze, drop, play, terrain, toys, walker } = start();
    daze();
    moth.stun(terrain, 9);
    moth.x = crawler.middle + 180;
    drop(crawler.middle);
    for (let i = 0; i < 60 && toys().length < 2; i++) {
      const way = toys().length === 0 ? 0 : moth.x - walker.x;
      play(0.05, { direction: Math.abs(way) < 12 ? 0 : way < 0 ? -1 : 1 });
    }
    expect(toys()).toEqual(['bounce 1', 'ride 2']);
  });
});

describe('the arrow and the prize', () => {
  it('shows the arrow only until somebody has understood', () => {
    const { crawler, daze, drop, play, run } = start();
    expect(run.toys?.invites(crawler)).toBe(false);
    daze();
    expect(run.toys?.invites(crawler)).toBe(true);
    drop(crawler.middle);
    play(0.8);
    expect(crawler.stunnedFor).toBeGreaterThan(0);
    expect(run.toys?.invites(crawler)).toBe(false);
  });

  it('puts one shard into the purse, and no counter gets confused', () => {
    const planet = planetById(ID);
    const nothing = { shards: new Set<string>(), steps: new Set<string>(), upgrades: new Set<string>() };
    const won = { ...nothing, shards: new Set([chainShardId(ID)]) };
    expect(shardsEarned(PLANETS, won)).toBe(shardsEarned(PLANETS, nothing) + 1);
    expect(shardsFound(planet, adventureOf(ID)!, won.shards)).toEqual([]);
  });
});
