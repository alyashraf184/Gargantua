import { describe, expect, it } from 'vitest';
import { SCAN } from '../src/config/tuning';
import { PLANETS } from '../src/data/planets';
import { HoldToAct } from '../src/logic/holdToAct';
import { findNearby, targetY } from '../src/logic/nearby';
import { TICK, terrainFor } from './helpers';

/** How long the ring takes in these tests. */
const SECONDS = 1.5;

/** Holds (or lets go of) the key for a while and collects everything that finished. */
function hold(ring: HoldToAct<string>, seconds: number, nearby: string | undefined, held: boolean) {
  const finished: string[] = [];
  for (let i = 0; i < Math.round(seconds / TICK); i++) {
    const goal = ring.update(TICK, nearby, SECONDS, held);
    if (goal) finished.push(goal);
  }
  return finished;
}

describe('holding the scan key', () => {
  it('finishes when the ring is full, and not before', () => {
    const ring = new HoldToAct<string>(SCAN.emptySeconds);
    expect(hold(ring, 1.4, 'crystals', true)).toEqual([]);
    expect(ring.progress).toBeGreaterThan(0.9);
    expect(hold(ring, 0.2, 'crystals', true)).toEqual(['crystals']);
  });

  it('happens once, until the key is let go', () => {
    const ring = new HoldToAct<string>(SCAN.emptySeconds);
    expect(hold(ring, 6, 'crystals', true)).toEqual(['crystals']);
    hold(ring, 0.1, 'crystals', false);
    expect(hold(ring, 1.6, 'crystals', true)).toEqual(['crystals']);
  });

  it('empties slowly if you let go, and carries on if you press again', () => {
    const ring = new HoldToAct<string>(SCAN.emptySeconds);
    hold(ring, 1.2, 'crystals', true);
    hold(ring, 0.1, 'crystals', false);
    expect(ring.progress).toBeGreaterThan(0.5);
    expect(ring.goal).toBe('crystals');
    hold(ring, 1, 'crystals', false);
    expect(ring.progress).toBe(0);
    expect(ring.goal).toBeUndefined();
  });

  it('empties if you walk away while holding', () => {
    const ring = new HoldToAct<string>(SCAN.emptySeconds);
    hold(ring, 1.2, 'crystals', true);
    expect(hold(ring, 2, undefined, true)).toEqual([]);
    expect(ring.progress).toBe(0);
  });

  it('is empty at once if something hits you, and starts again if you still hold the key', () => {
    const ring = new HoldToAct<string>(SCAN.emptySeconds);
    hold(ring, 1.4, 'crystals', true);
    ring.interrupt();
    expect(ring).toMatchObject({ goal: undefined, progress: 0 });
    expect(hold(ring, 1.4, 'crystals', true)).toEqual([]);
    expect(hold(ring, 0.2, 'crystals', true)).toEqual(['crystals']);
  });

  it('starts again for a different target', () => {
    const ring = new HoldToAct<string>(SCAN.emptySeconds);
    hold(ring, 1.4, 'crystals', true);
    expect(hold(ring, 1.4, 'star', true)).toEqual([]);
    expect(hold(ring, 0.2, 'star', true)).toEqual(['star']);
  });
});

describe('what is nearby', () => {
  for (const planet of PLANETS) {
    const terrain = terrainFor(planet);

    it(`${planet.name}: every target can be scanned from its own spot`, () => {
      for (const target of planet.targets) {
        const nearby = findNearby(planet, terrain, target.x, targetY(target, terrain));
        expect(nearby).toEqual({ kind: 'target', target });
      }
    });

    it(`${planet.name}: the ship can be boarded where you arrive`, () => {
      const { shipX } = planet.layout;
      expect(findNearby(planet, terrain, shipX, terrain.groundY(shipX))).toEqual({ kind: 'ship' });
    });

    it(`${planet.name}: no two things are within reach at once`, () => {
      const { shipX } = planet.layout;
      const spots = [
        { name: 'ship', x: shipX, y: terrain.groundY(shipX) },
        ...planet.targets.map((t) => ({ name: t.title, x: t.x, y: targetY(t, terrain) })),
      ];
      for (const a of spots) {
        for (const b of spots) {
          if (a.name >= b.name || Math.abs(a.y - b.y) > SCAN.reachUpAndDown) continue;
          expect(Math.abs(a.x - b.x), `${a.name} and ${b.name}`).toBeGreaterThan(SCAN.reach * 2);
        }
      }
    });
  }
});
