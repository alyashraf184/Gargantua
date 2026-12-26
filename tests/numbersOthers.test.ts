import { describe, expect, it } from 'vitest';
import { gravityOf } from './helpers';
import {
  artNotesOf, AU_KM, cancri, celsius, EARTH_MASS_KG, EARTH_OCEANS_KG, EARTH_RADIUS_KM, hd, JUPITER_RADIUS_KM, lhs, lp,
  MOON, near, siblingOf, starlight, starWidth, textOf, widthInMoons,
} from './numbers';

/** The planets of other stars: do the numbers in the texts match the data? */

describe('55 Cancri e', () => {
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
    expect(text).toContain(`about ${near(starWidth(cancri), 10)} times as wide as our Sun`);
  });

  it('the lava sea', () => {
    const text = textOf('55-cancri-e/lava-sea');
    const degrees = celsius(cancri.temperature.value);
    expect(text).toContain(`roughly ${near(degrees, 100).toLocaleString('en-US')} °C`);
    expect(text).toContain('oven reaches about 450 °C. This is around 1,000 degrees hotter');
    expect(degrees - 450).toBeGreaterThan(950);
    expect(degrees - 450).toBeLessThan(1_150);
  });

  it('the starlight, in the notes about what we drew differently', () => {
    expect(artNotesOf(cancri)).toContain('more than 2,000 times as strong as sunlight on Earth');
    expect(starlight(cancri)).toBeGreaterThan(2_000);
    expect(starlight(cancri)).toBeLessThan(3_000);
  });
});

describe('LHS 1140 b', () => {
  it('almost twice as heavy', () => {
    const text = textOf('lhs-1140-b/heavy');
    expect(text).toContain('more than five times the mass of Earth');
    expect(lhs.massEarths.value).toBeGreaterThan(5);
    expect(lhs.massEarths.value).toBeLessThan(6);
    expect(text).toContain(`A 10 kg dumbbell would feel like about ${Math.round(gravityOf(lhs) * 10)} kg`);
    // Twice the gravity means half the height, with the same push.
    expect(text).toContain('only about half as high');
    expect(1 / gravityOf(lhs)).toBeCloseTo(0.5, 1);
  });

  it('one round ocean', () => {
    const text = textOf('lhs-1140-b/bulls-eye');
    expect(text).toContain('about 4,000 km wide');
    expect(text).toContain('Our whole Moon could swim in it');
    expect(MOON.radiusKm * 2).toBeLessThan(4_000);
  });

  it('a wet planet', () => {
    const text = textOf('lhs-1140-b/wet-inside');
    expect(text).toContain('about 10 to 20% of its whole weight');
    expect(text).toContain('all the oceans of Earth more than 2,000 times');
    const leastWater = 0.1 * lhs.massEarths.value * EARTH_MASS_KG;
    expect(leastWater / EARTH_OCEANS_KG).toBeGreaterThan(2_000);
  });

  it('the size of the star, in the notes about what we drew differently', () => {
    expect(artNotesOf(lhs)).toContain('a bit more than twice as wide as our Sun');
    expect(starWidth(lhs)).toBeGreaterThan(2);
    expect(starWidth(lhs)).toBeLessThan(2.5);
  });
});

describe('LP 791-18 d', () => {
  const neighbor = siblingOf(lp, 'c');

  it('the big neighbor', () => {
    const text = textOf('lp-791-18-d/big-neighbor');
    expect(text).toContain('about two and a half times as wide as Earth');
    expect(neighbor.radiusEarths).toBeCloseTo(2.5, 1);
    const away = Math.abs(neighbor.orbitAu - lp.orbitAu.value) * AU_KM;
    expect(text).toContain(`${(away / 1e6).toFixed(2)} million km`);
    expect(text).toContain('more than twice as wide as our Moon');
    expect(widthInMoons(lp, 'c')).toBeGreaterThan(2);
    expect(widthInMoons(lp, 'c')).toBeLessThan(2.6);
  });

  it('comes close about every six days', () => {
    // The year of the neighbor follows from the size of its orbit (Kepler's third law).
    const neighborYear = lp.yearDays.value * (neighbor.orbitAu / lp.orbitAu.value) ** 1.5;
    const between = 1 / (1 / lp.yearDays.value - 1 / neighborYear);
    expect(textOf('lp-791-18-d/big-neighbor')).toContain('About every six days');
    expect(Math.round(between)).toBe(6);
  });

  it('as big as Earth', () => {
    expect(lp.intro).toContain('As big as Earth');
    expect(lp.radiusEarths.value).toBeCloseTo(1, 1);
  });

  it('is too hot for water on the side that faces the star', () => {
    expect(textOf('lp-791-18-d/night-rain')).toContain('too hot for water');
    expect(celsius(lp.temperature.value)).toBeGreaterThan(100);
  });

  it('the size of the star, in the notes about what we drew differently', () => {
    expect(artNotesOf(lp)).toContain(`about ${Math.round(starWidth(lp))} times as wide as our Sun`);
  });
});

describe('HD 189733 b', () => {
  /** From Louden and Wheatley 2015: the gas on the night side comes toward us this fast. */
  const windKmh = 8_690;

  it('the wind that never stops', () => {
    const text = textOf('hd-189733-b/sideways-wind');
    expect(text).toContain(`about ${windKmh.toLocaleString('en-US')} km/h fast`);
    const strongestGust = 408;
    expect(text).toContain(`${strongestGust} km/h`);
    expect(text).toContain(`${Math.round(windKmh / strongestGust)} times as fast`);
    const hoursAroundEarth = (2 * Math.PI * EARTH_RADIUS_KM) / windKmh;
    expect(text).toContain('once around the whole Earth in less than five hours');
    expect(hoursAroundEarth).toBeLessThan(5);
    expect(hoursAroundEarth).toBeGreaterThan(4);
  });

  it('rotten eggs', () => {
    const text = textOf('hd-189733-b/rotten-eggs');
    expect(text).toContain('at more than 900 °C');
    expect(celsius(hd.temperature.value)).toBeGreaterThan(900);
    expect(celsius(hd.temperature.value)).toBeLessThan(1_000);
    expect(text).toContain('bigger than Jupiter');
    expect(hd.radiusEarths.value * EARTH_RADIUS_KM).toBeGreaterThan(JUPITER_RADIUS_KM);
  });

  it('the size of the star, in the notes about what we drew differently', () => {
    expect(artNotesOf(hd)).toContain(`about ${Math.round(starWidth(hd))} times as wide as our Sun`);
  });
});
