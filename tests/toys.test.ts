import { describe, expect, it } from 'vitest';
import { JET, PULSE, RIDE, SEED } from '../src/config/adventureTuning';
import { adventureOf } from '../src/data/adventures';
import { planetById, PLANETS } from '../src/data/planets';
import { Moth } from '../src/logic/adventure/moth';
import { shardsEarned } from '../src/logic/adventure/purse';
import { chainShardId, shardsFound } from '../src/logic/adventure/saved';
import { Wishling } from '../src/logic/adventure/wishling';
import { startAdventure } from './playground';

const ID = 'trappist-1e';
const ROAMS = { from: 3330, to: 3560 };

/** One wishling and one dizzy moth, and nothing else that could get in the way. */
function start(changes = {}) {
  const game = startAdventure(ID, {
    changes: {
      hasStrongMoths: true,
      creatures: [{ kind: 'wishling', roams: ROAMS }, { kind: 'moth', x: 3445, y: 560 }],
      flares: undefined,
      winds: [],
      shards: [],
      ...changes,
    },
  });
  const [wishling, moth] = game.run.creatures as [Wishling, Moth];
  const ground = (x: number): number => game.terrain.groundY(x);
  const blow = (): void => void wishling.stun(game.terrain, PULSE.stunSeconds);
  /** Lets the explorer fall from somewhere. */
  const drop = (x: number, above = 120): void => {
    game.put(x, ground(x) - above);
    game.walker.standingOn = null;
    game.walker.coyote = 0;
  };
  const reach = (): void => game.play(0.005, { jump: true, holdsJump: true });
  const toys = (): string[] => game.events.flatMap((it) => (it.kind === 'toy' ? [`${it.what} ${it.chain}`] : []));
  return { ...game, wishling, moth, ground, blow, drop, reach, toys };
}

describe('the seeds of a wishling', () => {
  const floating = () => {
    // No moth here, or it would bump into somebody who flies this slowly.
    const game = start({ creatures: [{ kind: 'wishling', roams: ROAMS }] });
    game.blow();
    game.drop(game.wishling.x);
    game.reach();
    expect(game.toys()).toEqual(['float 1']);
    expect(game.run.toys.isFloating).toBe(true);
    return game;
  };

  it('carry you up first, and then slowly down and far to the side', () => {
    const { walker, play, run, ground } = floating();
    const from = { x: walker.x, y: walker.y };
    let highest = Infinity;
    play(SEED.risesFor + 0.3, { direction: -1 }, () => void (highest = Math.min(highest, walker.y)));
    expect(from.y - highest).toBeGreaterThan(90);
    play(1);
    expect(walker.vy).toBeGreaterThan(0);
    expect(walker.vy).toBeLessThan(SEED.sinks + 15);
    play(1.5, { direction: -1 });
    expect(from.x - walker.x).toBeGreaterThan(300);
    expect(walker.y).toBeLessThan(ground(walker.x));
    play(6);
    expect(run.toys.isFloating).toBe(false);
    expect(walker.standingOn).not.toBeNull();
  });

  it('are only there after a pulse, and only for somebody who reaches for them', () => {
    const noPulse = start();
    noPulse.drop(noPulse.wishling.x);
    noPulse.reach();
    expect(noPulse.toys()).toEqual([]);

    const noKey = start();
    noKey.blow();
    noKey.drop(noKey.wishling.x);
    noKey.play(0.5, { holdsJump: true });
    expect(noKey.toys()).toEqual([]);

    const farAway = start();
    farAway.blow();
    farAway.drop(farAway.wishling.x + SEED.reach + 30);
    farAway.reach();
    expect(farAway.toys()).toEqual([]);

    const honest = start();
    honest.blow();
    honest.drop(honest.wishling.x);
    honest.play(0.005, { jump: true, isHonest: true });
    expect(honest.toys()).toEqual([]);
  });

  it('do not catch somebody who only jumps off the ground', () => {
    const { blow, put, play, wishling, toys } = start();
    blow();
    put(wishling.x);
    play(0.005, { jump: true, holdsJump: true });
    play(0.9, { holdsJump: true });
    expect(toys()).toEqual([]);
  });

  it('let you go when you want it: with a jump, a dive, or a look at the truth', () => {
    const jump = floating();
    jump.play(0.6);
    jump.play(0.005, { jump: true });
    expect(jump.run.toys.isFloating).toBe(false);
    expect(jump.walker.vy).toBeLessThan(-200);

    const dive = floating();
    dive.play(0.6);
    dive.play(0.01, { dives: true });
    expect(dive.run.toys.isFloating).toBe(false);

    const truth = floating();
    truth.play(0.1, { isHonest: true });
    expect(truth.run.toys.isFloating).toBe(false);

    const again = floating();
    again.run.restart();
    expect(again.run.toys.isFloating).toBe(false);
  });

  it('never carry anybody through a wall or out of the picture', () => {
    const { play, walker, terrain } = floating();
    play(5, { direction: -1 }, () => {
      expect(walker.y).toBeGreaterThanOrEqual(JET.ceiling - 30);
      expect(walker.y).toBeLessThanOrEqual(terrain.groundY(walker.x) + 0.01);
    });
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
    expect(run.toys.isRiding).toBe(true);
    expect(Math.hypot(moth.x - walker.x, moth.y - walker.y)).toBeLessThan(20);
    expect(walker.x - from).toBeGreaterThan(200);
    play(RIDE.seconds, { direction: 1 });
    expect(run.toys.isRiding).toBe(false);
    expect(moth.mood).toBe('returning');
    play(2);
    expect(walker.standingOn).not.toBeNull();
  });

  it('can be left with a jump, a bump or a look at the truth', () => {
    const jump = mounted();
    jump.play(0.5);
    jump.play(0.005, { jump: true, holdsJump: true });
    expect(jump.run.toys.isRiding).toBe(false);
    expect(jump.walker.vy).toBeLessThan(-300);

    const truth = mounted();
    truth.play(0.1, { isHonest: true });
    expect(truth.run.toys.isRiding).toBe(false);

    const bump = mounted();
    bump.play(0.4);
    Object.assign(bump.wishling, { mood: 'bursting', since: 0, x: bump.walker.x });
    bump.walker.y = bump.ground(bump.walker.x) - 60;
    bump.play(0.05);
    expect(bump.kinds()).toContain('hurt wishling');
    expect(bump.run.toys.isRiding).toBe(false);

    const again = mounted();
    again.run.restart();
    expect(again.run.toys.isRiding).toBe(false);
    expect(again.moth.mood).toBe('circling');
  });

  it('does not mind a pulse from the one it carries', () => {
    const { run, moth, play } = mounted();
    play(0.01, { pulse: true });
    expect(moth.mood).toBe('carrying');
    expect(run.toys.isRiding).toBe(true);
  });

  it('is only strong enough where the planet says so', () => {
    const game = start({ hasStrongMoths: undefined });
    game.moth.stun(game.terrain, PULSE.stunSeconds);
    game.play(1);
    game.drop(game.moth.x);
    game.play(0.9);
    expect(game.toys()).toEqual([]);
  });
});

describe('the arrow and the prize', () => {
  it('shows the arrow only until somebody has understood', () => {
    const { wishling, blow, drop, reach, run } = start();
    expect(run.toys.invites(wishling)).toBe(false);
    blow();
    expect(run.toys.invites(wishling)).toBe(true);
    drop(wishling.x);
    reach();
    expect(wishling.stunnedFor).toBeGreaterThan(0);
    expect(run.toys.invites(wishling)).toBe(false);
  });

  it('wins a prize for two flights without touching the ground', () => {
    const { wishling, blow, drop, reach, play, toys, run } = start();
    blow();
    drop(wishling.x);
    reach();
    play(0.5);
    run.toys.letGo();
    play(0.1);
    reach();
    expect(toys()).toEqual(['float 1', 'float 2', 'prize 2']);
    play(8);
    expect(run.toys.chain).toBe(0);
  });

  it('puts one shard into the purse, and no counter gets confused', () => {
    const planet = planetById(ID);
    const nothing = { shards: new Set<string>(), steps: new Set<string>(), upgrades: new Set<string>() };
    const won = { ...nothing, shards: new Set([chainShardId(ID)]) };
    expect(shardsEarned(PLANETS, won)).toBe(shardsEarned(PLANETS, nothing) + 1);
    expect(shardsFound(planet, adventureOf(ID)!, won.shards)).toEqual([]);
  });
});
