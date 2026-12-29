import { describe, expect, it } from 'vitest';
import page from '../index.html?raw';
import { ENDING, VIEW } from '../src/config/tuning';
import { FINALE, FINALE_SOURCES, NEAREST_BLACK_HOLE_LIGHT_YEARS } from '../src/data/finale';
import { PLANETS, SOURCES, SYSTEMS } from '../src/data/planets';
import { darkRadiusAt } from '../src/logic/approach';
import { captionAt, CAPTIONS, revealAt } from '../src/logic/endingStory';
import { seenPlaceOf } from '../src/logic/lens';
import { countAllTargets } from '../src/logic/progress';
import { Director } from '../src/space/ending/director';
import { MOST_LAMPS } from '../src/space/deepFieldGlsl';
import { NAMED_STARS } from '../src/space/ending/namedStars';

const middle = { x: VIEW.width / 2, y: VIEW.height / 2 };

describe('the quiet lines during the flight', () => {
  it('come one after another, with time to read and time to just look', () => {
    let before = 0;
    for (const { from, to } of CAPTIONS) {
      expect(from - before).toBeGreaterThanOrEqual(5);
      expect(to - from).toBeGreaterThanOrEqual(5);
      before = to;
    }
    expect(before).toBeLessThan(ENDING.flightSeconds);
  });

  it('are found by the clock', () => {
    for (const caption of CAPTIONS) {
      expect(captionAt(caption.from)).toBe(caption);
      expect(captionAt(caption.to)).toBeUndefined();
    }
  });

  it('do not say the name or the answer yet', () => {
    for (const { text } of CAPTIONS) expect(text).not.toMatch(/gargantua|black hole/i);
  });
});

describe('the last look', () => {
  it('starts with the dark closed and ends with the real stars', () => {
    expect(revealAt(0)).toEqual({ pond: 1, open: 0, bend: 1, rings: 1, wire: 0, labels: 0 });
    expect(revealAt(ENDING.revealSeconds)).toEqual({
      pond: 0,
      open: 1,
      bend: 0,
      rings: 0,
      wire: 1,
      labels: 1,
    });
  });

  it('never mixes the mirror image with the open view', () => {
    for (let now = 0; now <= ENDING.revealSeconds; now += 0.02) {
      const { pond, open } = revealAt(now);
      expect(Math.min(pond, open)).toBe(0);
    }
  });

  it('names the stars only when they are nearly home', () => {
    for (let now = 0; now <= ENDING.revealSeconds; now += 0.02) {
      const { bend, labels } = revealAt(now);
      if (labels > 0) expect(bend).toBeLessThan(0.15);
    }
  });

  it('is held for about six seconds', () => {
    expect(ENDING.holdSeconds).toBeGreaterThanOrEqual(6);
    expect(ENDING.holdSeconds).toBeLessThanOrEqual(8);
  });
});

describe('the real stars', () => {
  it('are the Sun and every star that the player has visited', () => {
    expect(NAMED_STARS.map(({ name }) => name)).toEqual(['The Sun', ...SYSTEMS.map(({ name }) => name)]);
    expect(NAMED_STARS.length).toBeLessThanOrEqual(MOST_LAMPS);
  });

  it('have enough room for their names', () => {
    for (const star of NAMED_STARS) {
      for (const other of NAMED_STARS) {
        if (other === star || other.labelSide !== star.labelSide) continue;
        expect(Math.abs(other.y - star.y), `${star.name} and ${other.name}`).toBeGreaterThan(85);
      }
    }
  });

  it('are truly behind the dark circle', () => {
    for (const star of NAMED_STARS) {
      const away = Math.hypot(star.x - middle.x, star.y - middle.y);
      expect(away).toBeLessThan(ENDING.endDarkRadius * 0.75);
    }
  });

  it('can be seen next to it for the whole flight, because their light is bent', () => {
    for (let now = 0; now <= ENDING.flightSeconds; now += 0.5) {
      const dark = darkRadiusAt(now);
      for (const star of NAMED_STARS) {
        const seen = seenPlaceOf(star, middle, dark * ENDING.ringRatio);
        expect(Math.hypot(seen.x - middle.x, seen.y - middle.y)).toBeGreaterThan(dark);
      }
    }
  });
});

describe('the director', () => {
  it('plays the parts in order', async () => {
    const director = new Director();
    const story: string[] = [];
    const play = (async () => {
      await director.wait(1);
      story.push('first');
      await director.wait(1);
      story.push('second');
    })();
    const pass = async (seconds: number): Promise<void> => {
      director.update(seconds);
      await Promise.resolve();
      await Promise.resolve();
    };
    await pass(0.6);
    expect(story).toEqual([]);
    await pass(0.6);
    expect(story).toEqual(['first']);
    await pass(1.1);
    await play;
    expect(story).toEqual(['first', 'second']);
  });

  it('lets no time pass while paused', () => {
    const director = new Director();
    const seen: number[] = [];
    void director.playFor(2, (passed) => seen.push(passed));
    director.update(0.5);
    director.isPaused = true;
    director.update(5);
    director.isPaused = false;
    director.update(0.5);
    director.update(9);
    director.update(9);
    expect(seen).toEqual([0.5, 1, 2]);
  });
});

describe('the final card', () => {
  const everything = JSON.stringify(FINALE);

  it('keeps measured and imagined things apart', () => {
    expect(FINALE.measured.tag).toBe('measured');
    expect(FINALE.imagined.tag).toBe('imagined');
  });

  it('has a source for everything that is measured', () => {
    expect(FINALE.measured.sources.length).toBeGreaterThan(0);
    expect([...FINALE.measured.sources].sort()).toEqual(Object.keys(FINALE_SOURCES).sort());
    for (const { name, url } of Object.values(FINALE_SOURCES)) {
      expect(name).not.toBe('');
      expect(url).toMatch(/^https:\/\//);
    }
  });

  it('names the nearest known black hole, and says when that was true', () => {
    expect(NEAREST_BLACK_HOLE_LIGHT_YEARS).toBe(650);
    expect(everything).toContain('As of December 2026');
    expect(everything).toContain('Gaia BH21, about 650 light-years away');
    // Only this one. Older records, such as Gaia BH1, are out of date.
    expect(everything).not.toMatch(/BH(?!21\b)\d/);
  });

  it('is careful with what nobody can know', () => {
    expect(everything).toContain('No black hole is known near these planets.');
    expect(everything).not.toMatch(/there (are|is) no black hole/i);
  });

  it('gets its comparison right', () => {
    const [, km] = /about (\d+) km/.exec(FINALE.compare) ?? [];
    for (const system of SYSTEMS) {
      // The black hole is farther away than every star in the game, by at least this much.
      const ratio = NEAREST_BLACK_HOLE_LIGHT_YEARS / system.distanceLightYears.value;
      expect(Math.round(ratio)).toBeGreaterThanOrEqual(Number(km));
    }
    expect(Number(km)).toBeGreaterThan(5);
  });

  it('says that it does not count', () => {
    expect(FINALE.countNote).toMatch(/does not count/);
    expect(countAllTargets(PLANETS)).toBe(PLANETS.length * 5);
  });
});

describe('the secret', () => {
  it('is not given away by any planet, target, source or by the page itself', () => {
    expect(page).toContain('<title>Gargantua (Beta)</title>');
    for (const text of [JSON.stringify([PLANETS, SYSTEMS, SOURCES]), page]) {
      expect(text).not.toMatch(/black hole|event horizon|singularity/i);
    }
  });
});
