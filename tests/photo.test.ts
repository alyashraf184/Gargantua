import { describe, expect, it } from 'vitest';
import { PLANETS, systemOf } from '../src/data/planets';
import { PhotoLens } from '../src/logic/photoLens';
import { captionOf, photoName } from '../src/ui/photoPrint';

const STILL = { x: 0, y: 0, zoom: 0 };

describe('the camera of the photo mode', () => {
  const walk = (lens: PhotoLens, wish: Partial<typeof STILL>, seconds: number): void => {
    for (let time = 0; time < seconds; time += 1 / 60) lens.update({ ...STILL, ...wish }, 1 / 60);
  };

  it('begins exactly where the game was', () => {
    const lens = new PhotoLens({ x: 1000, y: 500 });
    walk(lens, {}, 1);
    expect(lens).toMatchObject({ x: 0, y: 0, zoom: 1 });
  });

  it('glides where you want, but never loses the explorer', () => {
    const lens = new PhotoLens({ x: 1000, y: 500 });
    walk(lens, { x: 1 }, 0.5);
    expect(lens.x).toBeGreaterThan(100);
    expect(lens.y).toBe(0);
    walk(lens, { x: 1, y: -1 }, 20);
    expect(lens.x).toBeCloseTo(1000, 0);
    expect(lens.y).toBeCloseTo(-500, 0);
  });

  it('comes closer and steps back, but only as far as the sky is painted', () => {
    const lens = new PhotoLens({ x: 1000, y: 500 });
    walk(lens, { zoom: 1 }, 20);
    expect(lens.zoom).toBeGreaterThan(2);
    walk(lens, { zoom: -1 }, 20);
    expect(lens.zoom).toBeLessThan(0.8);
    // The widest view that the game itself uses is 1.42 times as wide as usual.
    expect(1 / lens.zoom).toBeLessThan(1.42);
  });

  it('moves more carefully while you are very close', () => {
    const [far, near] = [new PhotoLens({ x: 1000, y: 500 }), new PhotoLens({ x: 1000, y: 500 })];
    walk(near, { zoom: 1 }, 10);
    for (const lens of [far, near]) walk(lens, { x: 1 }, 0.5);
    expect(near.x).toBeLessThan(far.x * 0.6);
  });
});

describe('the words on a photo', () => {
  it.each(PLANETS.map((planet) => [planet.name, planet] as const))('are honest about %s', (name, planet) => {
    const away = String(Math.round(systemOf(planet).distanceLightYears.value));
    for (const isReality of [true, false]) {
      const caption = captionOf(planet, isReality);
      expect(caption.name).toContain(name);
      expect(caption.line).toContain(away);
    }
    // Without the game around it, nobody should take the painting for a real photo.
    expect(captionOf(planet, false).line).toContain('imagined');
    expect(captionOf(planet, true).line).toContain('really known');
  });

  it('give every file its own name, without any strange letters', () => {
    const name = photoName(PLANETS[0], new Date(2027, 0, 5, 9, 3, 7));
    expect(name).toBe('gargantua-trappist-1e-2027-01-05-090307.png');
    expect(name).toMatch(/^[a-z0-9.-]+$/);
  });
});
