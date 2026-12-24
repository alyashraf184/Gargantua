import { describe, expect, it } from 'vitest';
import { planetById, systemOf } from '../src/data/planets';
import { formatNumber } from '../src/logic/format';
import { ENLARGED } from '../src/logic/neighbors';
import { gravityOf } from './helpers';

/**
 * The scan cards contain numbers, such as "82%". These tests work each one out
 * again from the planet data. If someone updates a measurement, the test for
 * the text that mentions it fails, so the two can never drift apart.
 */

// Our own neighborhood, from the NASA fact sheets listed in SOURCES.
const SUN = { temperatureK: 5772, radiusKm: 695_700 };
const JUPITER_RADIUS_KM = 71_492;
const EARTH_RADIUS_KM = 6_371;
const MOON = { radiusKm: 1_737.4, distanceKm: 384_400 };
const MERCURY_ORBIT_AU = 0.387;
const AU_KM = 149_597_870.7;

const e = planetById('trappist-1e');
const h = planetById('trappist-1h');
const cancri = planetById('55-cancri-e');
const trappist = systemOf(e);

function textOf(targetId: string): string {
  const target = [e, h, cancri].flatMap((planet) => planet.targets).find(({ id }) => id === targetId);
  if (!target) throw new Error(`No target called ${targetId}.`);
  return [...target.story, target.compare].join(' ');
}

const celsius = (kelvin: number): number => kelvin - 273.15;
const near = (value: number, step: number): number => Math.round(value / step) * step;
/** How wide something looks in the sky, in degrees. */
const width = (radiusKm: number, distanceKm: number): number =>
  (2 * Math.asin(radiusKm / distanceKm) * 180) / Math.PI;

function sibling(name: string) {
  const found = trappist.planets.find((planet) => planet.name === name);
  if (!found) throw new Error(`No planet ${name}.`);
  return found;
}

describe('numbers in the texts match the data: TRAPPIST-1 e', () => {
  it('footsteps', () => {
    const text = textOf('trappist-1e/footsteps');
    expect(text).toContain(`about ${Math.round(gravityOf(e) * 100)}%`);
    expect(text).toContain(`A 10 kg backpack would feel like about ${Math.round(gravityOf(e) * 10)} kg`);
  });

  it('the red star', () => {
    const text = textOf('trappist-1e/red-star');
    const { starTemperatureK, starRadiusSuns } = trappist;
    expect(text).toContain('less than half as hot as our Sun');
    expect(starTemperatureK.value / SUN.temperatureK).toBeLessThan(0.5);

    expect(text).toContain('only a little wider than the planet Jupiter');
    const comparedToJupiter = (starRadiusSuns.value * SUN.radiusKm) / JUPITER_RADIUS_KM;
    expect(comparedToJupiter).toBeGreaterThan(1);
    expect(comparedToJupiter).toBeLessThan(1.25);

    // A basketball is 24 cm wide and a cherry tomato about 3 cm.
    expect(text).toContain('basketball');
    expect(starRadiusSuns.value * 24).toBeCloseTo(3, 0);
  });
});

describe('numbers in the texts match the data: TRAPPIST-1 h', () => {
  it('neighbors in the sky', () => {
    const text = textOf('trappist-1h/neighbors');
    expect(trappist.planets).toHaveLength(7);
    expect(text).toContain('Seven planets');
    expect(Math.max(...trappist.planets.map((planet) => planet.orbitAu))).toBeLessThan(MERCURY_ORBIT_AU);

    const g = sibling('g');
    const gWidth = width(
      g.radiusEarths * EARTH_RADIUS_KM,
      (h.orbitAu.value - g.orbitAu) * AU_KM,
    );
    const moonWidth = width(MOON.radiusKm, MOON.distanceKm);
    expect(text).toContain(`about ${near((gWidth / moonWidth) * 100, 10)}% as wide as our Moon`);
  });

  it('a very long jump', () => {
    const text = textOf('trappist-1h/long-jump');
    expect(text).toContain(`about ${Math.round(gravityOf(h) * 100)}% of Earth's`);
    expect(text).toContain(`40 cm at home, the same jump here would take you up about ${near(40 / gravityOf(h), 10)} cm`);
  });

  it('the frozen ground', () => {
    const text = textOf('trappist-1h/frozen-ground');
    expect(text).toContain(`around ${formatNumber(near(celsius(h.temperature.value), 10))} °C`);
    expect(celsius(h.temperature.value)).toBeLessThan(-89.2);
  });

  it('the orbital rhythm', () => {
    // Planet g needs 12.352446 days (Agol 2021, like the other orbits).
    const text = textOf('trappist-1h/orbital-rhythm');
    expect(text).toContain(`takes ${h.yearDays.value.toFixed(1)} Earth days here, and ${(12.352446).toFixed(1)} on planet g`);
    expect(h.yearDays.value / 12.352446).toBeCloseTo(3 / 2, 1);
  });
});

describe('numbers in the texts match the data: 55 Cancri e', () => {
  it('heavy boots', () => {
    const text = textOf('55-cancri-e/heavy-boots');
    expect(text).toContain(`about ${Math.round(cancri.massEarths.value)} times as much stuff as Earth`);
    expect(cancri.radiusEarths.value).toBeGreaterThan(1.8);
    expect(cancri.radiusEarths.value).toBeLessThan(2);
    expect(text).toContain(`about ${gravityOf(cancri).toFixed(1)} times as strong`);
    expect(text).toContain(`about ${Math.round(gravityOf(cancri) * 10)} kg`);
  });

  it('the 18-hour year', () => {
    const text = textOf('55-cancri-e/short-year');
    const hours = cancri.yearDays.value * 24;
    expect(hours).toBeLessThan(18);
    expect(hours).toBeGreaterThan(17);

    const starWidth = width(
      systemOf(cancri).starRadiusSuns.value * SUN.radiusKm,
      cancri.orbitAu.value * AU_KM,
    );
    const times = near(starWidth / width(SUN.radiusKm, AU_KM), 10);
    expect(text).toContain(`about ${times} times as wide as our Sun`);
  });

  it('the lava sea', () => {
    const text = textOf('55-cancri-e/lava-sea');
    const degrees = celsius(cancri.temperature.value);
    expect(text).toContain(`roughly ${near(degrees, 100).toLocaleString('en-US')} °C`);
    expect(text).toContain('oven reaches about 450 °C. This is around 1,000 degrees hotter');
    expect(degrees - 450).toBeGreaterThan(950);
    expect(degrees - 450).toBeLessThan(1_150);
  });
});

describe('the writing', () => {
  it('uses the readable signs for minus and degrees everywhere', () => {
    for (const planet of [e, h, cancri]) {
      const texts = planet.targets.flatMap((target) => [...target.story, target.compare, target.clue]);
      for (const text of [planet.intro, planet.temperature.note, ...planet.notes, ...planet.artNotes, ...texts]) {
        expect(text, text).toMatch(/[.!?]$/);
        expect(text, text).not.toMatch(/ {2}|—|\d°C/);
      }
    }
  });
});

describe('the notes about what we drew differently', () => {
  const noteOf = (planet: typeof e): string => planet.artNotes.join(' ');
  /** How wide the star looks, compared with our Sun from Earth. */
  const starWidth = ({ orbitAu, ...planet }: typeof e): number => {
    const radiusKm = systemOf({ orbitAu, ...planet }).starRadiusSuns.value * SUN.radiusKm;
    return width(radiusKm, orbitAu.value * AU_KM) / width(SUN.radiusKm, AU_KM);
  };

  it('the size of the red star', () => {
    expect(noteOf(e)).toContain(`about ${Math.round(starWidth(e))} times as wide as our Sun`);
    expect(noteOf(h)).toContain('about twice as wide as our Sun');
    expect(Math.round(starWidth(h))).toBe(2);
  });

  it('the size of the neighbors', () => {
    expect(noteOf(h)).toContain('about twice as wide as they would look');
    expect(Math.round(ENLARGED)).toBe(2);
  });

  it('the starlight on 55 Cancri e', () => {
    const { starRadiusSuns, starTemperatureK } = systemOf(cancri);
    const power = starRadiusSuns.value ** 2 * (starTemperatureK.value / SUN.temperatureK) ** 4;
    const strength = power / cancri.orbitAu.value ** 2;
    expect(noteOf(cancri)).toContain('more than 2,000 times as strong as sunlight on Earth');
    expect(strength).toBeGreaterThan(2_000);
    expect(strength).toBeLessThan(3_000);
  });
});
