import { describe, expect, it } from 'vitest';
import { GLIDE } from '../src/config/tuning';
import { adventureOf } from '../src/data/adventures';
import { planetById, systemOf } from '../src/data/planets';
import type { LightPath } from '../src/data/types';
import { curveOf, dimmingAt, flareAt } from '../src/logic/lightCurves';
import { explore, Land } from './explorer';
import { startAdventure } from './playground';

const planet = planetById('trappist-1e');
const adventure = adventureOf('trappist-1e')!;
const paths = planet.layout.lightPaths!;
const pathOf = (shape: LightPath['shape']): LightPath => paths.find((it) => it.shape === shape)!;
const [orbit, flare, transit] = [pathOf('orbit'), pathOf('flare'), pathOf('transit')];

describe('the shapes of the golden paths', () => {
  it('has a dip that is the same on both sides, and flat before and after', () => {
    for (const place of [0.2, 0.6, 0.9, 1.1]) expect(dimmingAt(place)).toBeCloseTo(dimmingAt(-place), 6);
    expect(dimmingAt(0)).toBeCloseTo(1, 1);
    expect(dimmingAt(0.7)).toBeLessThan(dimmingAt(0.3));
    expect(dimmingAt(1.6)).toBe(0);
  });

  it('has a flare that comes quickly and goes slowly', () => {
    expect(flareAt(-1)).toBe(0);
    expect(flareAt(0)).toBeCloseTo(1, 1);
    // It is brighter than half of its strength for about one unit of time. That is how the unit is defined.
    const times = Array.from({ length: 4000 }, (_, i) => i / 1000 - 1);
    const bright = times.filter((time) => flareAt(time) >= 0.5);
    expect(bright.at(-1)! - bright[0]).toBeGreaterThan(0.85);
    expect(bright.at(-1)! - bright[0]).toBeLessThan(1.1);
    expect(-bright[0]).toBeLessThan(bright.at(-1)!);
    expect(flareAt(4)).toBeGreaterThan(0.05);
  });

  it('has an orbit that looks like a circle', () => {
    const { points, isLoop } = curveOf(orbit);
    const ways = points.map(({ x, y }) => Math.hypot(x - orbit.x, y - orbit.y));
    expect(isLoop).toBe(true);
    expect(Math.max(...ways) - Math.min(...ways)).toBeLessThan(0.1);
  });

  it('says the truth about how deep the real dip is', () => {
    const EARTH_RADII_IN_SUN = 109.1;
    const share = planet.radiusEarths.value / (systemOf(planet).starRadiusSuns.value * EARTH_RADII_IN_SUN);
    // "only about half a percent of the light"
    expect(share ** 2 * 100).toBeCloseTo(0.5, 1);
    expect(planet.artNotes.join(' ')).toContain('about half a percent of the light');
  });
});

describe('riding on light', () => {
  const START = { x: 5360, y: 565 };
  const begin = () => {
    const game = startAdventure('trappist-1e', { changes: { creatures: [], winds: [], flares: undefined } });
    const onStone = (x = START.x, y = START.y): void => {
      game.put(x, y);
      game.play(0.1);
    };
    return { ...game, onStone };
  };
  const LOOK = { isHonest: true };

  it('begins when somebody on a dream stone looks closely, and ends at the other side', () => {
    const { run, walker, play, onStone } = begin();
    onStone();
    expect(walker.standingOn).not.toBeNull();
    play(0.2, LOOK);
    expect(run.rides.isRiding).toBe(true);
    let lowest = 0;
    play(8, LOOK, () => void (lowest = Math.max(lowest, walker.y)));
    expect(walker.x).toBeCloseTo(transit.x + transit.width, 0);
    expect(lowest).toBeGreaterThan(transit.y + transit.height - 4);
    // It waits there, as long as somebody wants to look around.
    play(20, LOOK);
    expect(run.rides.isRiding).toBe(true);
    // Back in the dream, there is a stone below the boots.
    play(0.5);
    expect(run.rides.isRiding).toBe(false);
    expect(walker).toMatchObject({ y: 570, vy: 0 });
  });

  it('is never faster than a walk, and costs no energy', () => {
    const { run, walker, body, play, onStone } = begin();
    onStone();
    const speeds: number[] = [];
    play(6, LOOK, () => run.rides.isRiding && speeds.push(Math.hypot(walker.vx, walker.vy)));
    expect(Math.max(...speeds)).toBeLessThan(body.walkSpeed);
    expect(run.vitals.energy).toBe(run.vitals.mostEnergy);
  });

  it('turns around for whoever wants to go back', () => {
    const { run, walker, play, onStone } = begin();
    onStone();
    play(2.5, LOOK);
    const { x } = walker;
    play(1.5, { ...LOOK, direction: -1 });
    expect(run.rides.isRiding).toBe(true);
    expect(walker.x).toBeLessThan(x);
    play(6, { ...LOOK, direction: 0 });
    expect(walker.x).toBeCloseTo(transit.x, 0);
  });

  it('ends with a jump, and the same path does not catch you in the same moment', () => {
    const { run, walker, play, onStone } = begin();
    onStone();
    play(1, LOOK);
    const { y } = walker;
    play(1 / 120, { ...LOOK, jump: true, holdsJump: true });
    expect(run.rides.isRiding).toBe(false);
    let highest = y;
    play(0.6, { ...LOOK, holdsJump: true }, () => void (highest = Math.min(highest, walker.y)));
    expect(y - highest).toBeGreaterThan(120);
    // What goes up comes down, and lands on the light again.
    play(1, LOOK);
    expect(run.rides.isRiding).toBe(true);
  });

  it('lets somebody fall who leaves Reality View in the middle', () => {
    const { run, walker, terrain, play, onStone } = begin();
    onStone();
    play(3.2, LOOK);
    play(2);
    expect(run.rides.isRiding).toBe(false);
    // The stone bridge, or the ground below it.
    expect([terrain.groundY(walker.x), 795]).toContainEqual(walker.y);
  });

  it('goes around and around on an orbit, over the highest dream stone', () => {
    const { run, walker, play, onStone } = begin();
    onStone(1225, 440);
    play(1.2, { ...LOOK, direction: 1 });
    expect(run.rides.isRiding).toBe(true);
    const ys: number[] = [];
    play((Math.PI * orbit.width) / GLIDE.speed + 1, LOOK, () => ys.push(walker.y));
    expect(Math.min(...ys)).toBeCloseTo(orbit.y - orbit.height / 2, 0);
    expect(Math.max(...ys)).toBeCloseTo(orbit.y + orbit.height / 2, 0);
    // There is more than half a second to switch back above the stone.
    const stone = adventure.phantoms.find(({ y }) => y === 165)!;
    let above = 0;
    play((Math.PI * orbit.width) / GLIDE.speed, LOOK, () => {
      const isAbove = walker.x > stone.x && walker.x < stone.x + stone.width && walker.y < stone.y;
      if (isAbove) above += 1 / 120;
    });
    expect(above).toBeGreaterThan(0.6);
  });

  it('can be stepped on from the ground, and off again', () => {
    const { run, walker, play, onStone } = begin();
    onStone(1360, 558);
    play(1.5, LOOK);
    // Standing next to it is not enough.
    expect(run.rides.isRiding).toBe(false);
    play(0.6, { ...LOOK, direction: 1 });
    expect(run.rides.isRiding).toBe(true);
    let steppedOffAt: number | undefined;
    play(3, { ...LOOK, direction: -1 }, () => {
      if (!run.rides.isRiding) steppedOffAt ??= walker.x;
    });
    expect(steppedOffAt).toBeCloseTo(flare.x, -1);
    expect(walker.standingOn).toBe('ground');
  });

  it('is a safe place: nothing hunts, and no flare begins', () => {
    const { run, play, onStone } = begin();
    onStone();
    expect(run.isPeaceful).toBe(false);
    play(0.5, LOOK);
    expect(run.isPeaceful).toBe(true);
  });
});

describe('the riddles of TRAPPIST-1 e', () => {
  const cells = adventure.mission.steps.flatMap((step) => (step.do === 'collect' ? step.spots : [])).filter(({ y }) => y !== undefined);
  const canReach = (land: Land): boolean[] => {
    const spots = [...explore(land).spots.values()];
    return cells.map(({ x, y }) => spots.some((it) => Math.abs(it.x - x) < 24 && Math.abs(it.y - y!) < 20));
  };

  it('cannot be solved in one world alone', () => {
    const withoutLight = { ...planet, layout: { ...planet.layout, lightPaths: [] } };
    expect(canReach(new Land(withoutLight, adventure))).toEqual([false, false]);
  });

  it('can be solved with both', () => {
    expect(canReach(new Land(planet, adventure))).toEqual([true, true]);
  });
});
