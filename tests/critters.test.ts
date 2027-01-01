import { describe, expect, it } from 'vitest';
import { Flock, Peeker, Runner, School, Shadow, type Critter, type Fright, type Peep, type Visitor } from '../src/logic/life/critters';
import type { OpenGround } from '../src/logic/life/openGround';

const STEP = 1 / 60;
/** Flat ground with a hole between 1000 and 1100. */
const GROUND: OpenGround = { groundY: () => 600, isOpen: (x) => x > 50 && (x < 1000 || x > 1100) };
const FAR_AWAY: Visitor = { x: 5000, y: 600, vx: 0, facing: 1 };

/** The same "luck" every time, so that a test never fails on a bad day. */
function dice(seed = 7): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function live(it: Critter, seconds: number, visitor: Visitor | ((time: number) => Visitor), fright?: Fright): Peep[] {
  const heard: Peep[] = [];
  for (let time = 0; time < seconds; time += STEP) {
    const peep = it.step(STEP, typeof visitor === 'function' ? visitor(time) : visitor, time === 0 ? fright : undefined);
    if (peep) heard.push(peep);
  }
  return heard;
}

describe('a flock of birds', () => {
  const near: Visitor = { x: 480, y: 600, vx: 100, facing: 1 };

  it('sits on open ground, with some room between two birds', () => {
    const { birds } = new Flock(1050, 6, GROUND, dice());
    expect(birds).toHaveLength(6);
    for (const { seat } of birds) expect(GROUND.isOpen(seat.x)).toBe(true);
    const seats = birds.map(({ seat }) => seat.x).sort((a, b) => a - b);
    for (let i = 1; i < seats.length; i++) expect(seats[i] - seats[i - 1]).toBeGreaterThan(15);
  });

  it('stays calm as long as nobody is close', () => {
    const flock = new Flock(500, 5, GROUND, dice());
    expect(live(flock, 10, FAR_AWAY)).toEqual([]);
    expect(flock.birds.every(({ mood }) => mood === 'sitting')).toBe(true);
  });

  it('flies up when somebody comes, all of them together and only with one sound', () => {
    const flock = new Flock(500, 5, GROUND, dice());
    expect(live(flock, 2.5, near)).toEqual(['flutter']);
    for (const { mood, y } of flock.birds) {
      expect(mood).toBe('flying');
      expect(y).toBeLessThan(480);
    }
  });

  it('does not come back while somebody stands there, and sits in its old places afterwards', () => {
    const flock = new Flock(500, 5, GROUND, dice());
    live(flock, 20, near);
    expect(flock.birds.some(({ mood }) => mood === 'sitting')).toBe(false);
    live(flock, 14, FAR_AWAY);
    for (const { mood, x, seat } of flock.birds) {
      expect(mood).toBe('sitting');
      expect(x).toBe(seat.x);
    }
  });

  it('notices a pulse from farther away than a person', () => {
    const flock = new Flock(500, 5, GROUND, dice());
    live(flock, 1.5, { ...FAR_AWAY, x: 800 }, { x: 800, y: 600, reach: 420 });
    expect(flock.birds.every(({ mood }) => mood === 'flying')).toBe(true);
  });
});

describe('a school of fish', () => {
  const room = { top: 500, bottom: () => 900 };

  it('never leaves the water', () => {
    const school = new School({ x: 500, y: 520 }, 12, room, dice());
    for (let time = 0; time < 40; time += STEP) {
      const fright = Math.round(time / STEP) % 300 === 0 ? { x: 500, y: 700, reach: 400 } : undefined;
      school.step(STEP, { x: 500 + 200 * Math.sin(time), y: 640, vx: 200 * Math.cos(time), facing: 1 }, fright);
      for (const { x, y } of school.fish) {
        expect(y).toBeGreaterThanOrEqual(500);
        expect(y).toBeLessThanOrEqual(900);
        expect(Math.abs(x - 500)).toBeLessThan(900);
      }
    }
  });

  it('gets curious as soon as somebody rests', () => {
    const school = new School({ x: 500, y: 700 }, 12, room, dice());
    const visitor: Visitor = { x: 760, y: 720, vx: 0, facing: 1 };
    const away = (): number => school.fish.reduce((sum, it) => sum + Math.hypot(it.x - visitor.x, it.y - visitor.y), 0) / 12;
    live(school, 1, visitor);
    const before = away();
    live(school, 9, visitor);
    expect(away()).toBeLessThan(before * 0.75);
  });
});

describe('somebody in a hole', () => {
  it('looks out carefully, and only comes out completely if nothing happens', () => {
    const peeker = new Peeker(500, GROUND, dice());
    const visitor: Visitor = { x: 760, y: 600, vx: 0, facing: -1 };
    live(peeker, 2.7, visitor);
    expect(peeker.up).toBeGreaterThan(0.2);
    live(peeker, 3, visitor);
    expect(peeker.up).toBeGreaterThan(0.95);
    expect(peeker.look).toBeGreaterThan(0.9);
  });

  it('is gone in a moment when somebody comes close, with a little squeak', () => {
    const peeker = new Peeker(500, GROUND, dice());
    live(peeker, 8, { x: 760, y: 600, vx: 0, facing: -1 });
    expect(live(peeker, 0.35, { x: 560, y: 600, vx: -200, facing: -1 })).toEqual(['squeak']);
    expect(peeker.up).toBeLessThan(0.1);
  });

  it('has no reason to look out if nobody is there', () => {
    const peeker = new Peeker(500, GROUND, dice());
    live(peeker, 10, FAR_AWAY);
    expect(peeker.up).toBeLessThan(0.01);
  });
});

describe('a shy friend', () => {
  it('follows somebody who looks the other way', () => {
    const shadow = new Shadow(400, GROUND, dice());
    live(shadow, 6, { x: 700, y: 600, vx: 0, facing: 1 });
    expect(shadow.x).toBeGreaterThan(560);
    // It keeps a polite distance.
    expect(700 - shadow.x).toBeGreaterThan(40);
  });

  it('does not move at all while somebody looks at it', () => {
    const shadow = new Shadow(400, GROUND, dice());
    expect(live(shadow, 6, { x: 700, y: 600, vx: 0, facing: -1 })).toEqual([]);
    expect(shadow.x).toBe(400);
    expect(shadow.mood).toBe('frozen');
  });

  it('never hops into a hole, and never runs away for good', () => {
    const shadow = new Shadow(900, GROUND, dice());
    for (let time = 0; time < 60; time += STEP) {
      shadow.step(STEP, { x: 1300, y: 600, vx: 0, facing: 1 });
      if (shadow.mood !== 'hopping') expect(GROUND.isOpen(shadow.x)).toBe(true);
      expect(Math.abs(shadow.x - 900)).toBeLessThan(700);
    }
  });
});

describe('a pebble with legs', () => {
  it('is only a pebble until somebody comes close', () => {
    const runner = new Runner(500, GROUND, dice());
    live(runner, 5, FAR_AWAY);
    expect(runner.stands).toBeLessThan(0.01);
    expect(runner.x).toBe(500);
  });

  it('runs away, sits down again, and always stays around its home', () => {
    const runner = new Runner(500, GROUND, dice());
    expect(live(runner, 0.2, { x: 440, y: 600, vx: 100, facing: 1 })).toEqual(['squeak']);
    expect(runner.stands).toBeGreaterThan(0.9);
    live(runner, 4, FAR_AWAY);
    expect(runner.x).toBeGreaterThan(600);
    expect(runner.stands).toBeLessThan(0.05);
    // Somebody chases it for a whole minute.
    for (let time = 0; time < 60; time += STEP) {
      runner.step(STEP, { x: runner.x - 50, y: 600, vx: 150, facing: 1 });
      expect(GROUND.isOpen(runner.x)).toBe(true);
      expect(Math.abs(runner.x - 500)).toBeLessThan(400);
    }
  });
});

describe('while somebody drinks tea', () => {
  const guest: Visitor = { x: 500, y: 600, vx: 0, facing: 1, isAtTea: true };

  it('birds land again, even right next to the rug', () => {
    const flock = new Flock(560, 5, GROUND, dice());
    live(flock, 2.5, { ...guest, isAtTea: false, vx: 100 });
    expect(flock.birds.every(({ mood }) => mood === 'flying')).toBe(true);
    live(flock, 20, guest);
    expect(flock.birds.every(({ mood }) => mood === 'sitting')).toBe(true);
  });

  it('whoever lives in a hole looks out of it, as close as it may be', () => {
    const peeker = new Peeker(560, GROUND, dice());
    expect(live(peeker, 6, guest)).toEqual([]);
    expect(peeker.up).toBeGreaterThan(0.95);
  });

  it('snowballs come closer while you watch, and pebbles come on tiptoe', () => {
    const shadow = new Shadow(800, GROUND, dice());
    const runner = new Runner(760, GROUND, dice());
    live(shadow, 12, guest);
    live(runner, 12, guest);
    for (const { x } of [shadow, runner]) {
      expect(x).toBeLessThan(660);
      // But nobody sits in your tea.
      expect(x - guest.x).toBeGreaterThan(50);
    }
  });

  it('a pulse still scares everybody', () => {
    const runner = new Runner(620, GROUND, dice());
    expect(live(runner, 1, guest, { x: 500, y: 600, reach: 300 })).toContain('squeak');
  });
});
