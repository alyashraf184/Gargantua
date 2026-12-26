import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import { flightOf } from '../src/data/flights';
import { formatNumber } from '../src/logic/format';
import { ENLARGED, shareCovered } from '../src/logic/neighbors';
import { gravityOf } from './helpers';
import {
  artNotesOf, b, celsius, e, f, g, h, JUPITER_RADIUS_KM, MERCURY_ORBIT_AU, MOON, near, siblingOf, starWidth, SUN, textOf,
  trappist, widthInMoons,
} from './numbers';

/** The planets of TRAPPIST-1: do the numbers in the texts match the data? */

describe('TRAPPIST-1 e', () => {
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

  it('real asteroid belts, on the way there', () => {
    // NASA counts asteroids that are at least one mile wide. They are 1.9 million miles apart.
    const KM_PER_MILE = 1.609344;
    const apartKm = 1_900_000 * KM_PER_MILE;
    const text = flightOf(e.id)!.notes.map((note) => note.text).join(' ');
    expect(text).toContain(`wider than ${KM_PER_MILE.toFixed(1)} km`);
    expect(text).toContain(`about ${Math.round(apartKm / 1_000_000)} million km apart`);
    expect(text).toContain(`almost ${Math.ceil(apartKm / MOON.distanceKm)} times as far as the Moon`);
  });
});

describe('TRAPPIST-1 h', () => {
  it('neighbors in the sky', () => {
    const text = textOf('trappist-1h/neighbors');
    expect(trappist.planets).toHaveLength(7);
    expect(text).toContain('Seven planets');
    expect(Math.max(...trappist.planets.map((planet) => planet.orbitAu))).toBeLessThan(MERCURY_ORBIT_AU);
    expect(text).toContain(`about ${near(widthInMoons(h, 'g') * 100, 10)}% as wide as our Moon`);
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
    const text = textOf('trappist-1h/orbital-rhythm');
    expect(text).toContain(`takes ${h.yearDays.value.toFixed(1)} Earth days here, and ${g.yearDays.value.toFixed(1)} on planet g`);
    expect(h.yearDays.value / g.yearDays.value).toBeCloseTo(3 / 2, 1);
  });
});

describe('TRAPPIST-1 g', () => {
  it('almost home', () => {
    const text = textOf('trappist-1g/almost-home');
    const more = (value: number): number => Math.round((value - 1) * 100);
    expect(text).toContain(`about ${more(g.radiusEarths.value)}% wider than Earth, and about ${more(g.massEarths.value)}% heavier`);
    expect(text).toContain(`only about ${more(gravityOf(g))}% stronger`);
    expect(text).toContain(`60 kg at home, it would show about ${Math.round(gravityOf(g) * 60)} kg here`);
  });

  it('a bite out of the star', () => {
    const text = textOf('trappist-1g/star-bite');
    const every = 1 / (1 / f.yearDays.value - 1 / g.yearDays.value);
    expect(text).toContain(`About every ${Math.round(every)} days, planet f overtakes`);
    expect(siblingOf(g, 'f').orbitAu).toBeLessThan(g.orbitAu.value);
    expect(text).toContain('about a fifth of it');
    expect(shareCovered(g, trappist, 'f')).toBeCloseTo(1 / 5, 1);
  });

  it('is the largest of the seven', () => {
    expect(g.intro).toContain('The largest of the seven planets');
    expect(Math.max(...trappist.planets.map(({ radiusEarths }) => radiusEarths))).toBe(g.radiusEarths.value);
  });
});

describe('TRAPPIST-1 f', () => {
  it('is about as large and as heavy as Earth', () => {
    expect(f.intro).toContain('About as large and as heavy as Earth');
    expect(f.radiusEarths.value).toBeCloseTo(1, 1);
    expect(f.massEarths.value).toBeCloseTo(1, 1);
  });

  it('forty birthdays', () => {
    const text = textOf('trappist-1f/birthdays');
    expect(text).toContain(`only about ${Math.round(f.yearDays.value)} days`);
    expect(text).toContain(`about ${near(365.25 / f.yearDays.value, 5)} of them here`);
  });

  it('a lid of ice', () => {
    const text = textOf('trappist-1f/ice-lid');
    // The thinnest and the thickest ice in the model of Kleisioti (2026), and the ocean below it. In km.
    const [ice, ocean] = [[4.7, 6.8], [111, 117]];
    expect(text).toContain(`about ${ice.map(Math.round).join(' to ')} km thick`);
    expect(text).toContain('more than 100 km deep');
    expect(Math.min(...ocean)).toBeGreaterThan(100);
  });

  it('too light for a rock', () => {
    const text = textOf('trappist-1f/water-share');
    // Agol (2021), if the core is like the one of Earth. And the water of Earth, from the USGS, in percent of its weight.
    const [here, onEarth] = [4.5, 0.023];
    expect(text).toContain(`about ${Math.round(here)}% of the whole weight`);
    expect(text).toContain(`${onEarth.toFixed(2)}% that Earth has`);
    expect(text).toContain(`about ${near((here / onEarth) * f.massEarths.value, 50)} glasses`);
  });
});

describe('TRAPPIST-1 b', () => {
  it('a giant sun', () => {
    const text = textOf('trappist-1b/giant-sun');
    expect(text).toContain(`only about ${Math.round(b.yearDays.value * 24)} hours`);
    expect(text).toContain(`about ${Math.round(starWidth(b))} times as wide as our Sun`);
    // A pea is about 8 mm wide, and an orange about 8 cm.
    expect(text).toContain('like a pea, this star would look like an orange');
    expect(near(starWidth(b), 5)).toBe(80 / 8);
    expect(Math.min(...trappist.planets.map(({ orbitAu }) => orbitAu))).toBe(b.orbitAu.value);
  });

  it('breakfast on a rock', () => {
    const text = textOf('trappist-1b/breakfast');
    const here = Math.round(celsius(b.temperature.value));
    expect(text).toContain(`about ${here} °C`);
    // The recipe says 450 °F.
    const oven = near(((450 - 32) * 5) / 9, 10);
    expect(text).toContain(`bakes at about ${oven} °C`);
    expect(oven - here).toBeLessThan(20);
    const dangers = adventureOf(b.id)!.dangers.map((note) => note.text).join(' ');
    expect(dangers).toContain(`about ${here} °C`);
    // Light gets weaker with the square of the distance.
    const stronger = (e.orbitAu.value / b.orbitAu.value) ** 2;
    expect(dangers).toContain(`about ${Math.round(stronger)} times as strong as on planet e`);
  });

  it('many flares, on the way there', () => {
    // Howard (2023) saw flares of this size 3.6 times a day.
    const text = flightOf(b.id)!.notes.map((note) => note.text).join(' ');
    expect(text).toContain(`${Math.floor(3.6)} to ${Math.ceil(3.6)} times a day`);
  });
});

describe('the notes about what we drew differently', () => {
  it('say how big the red star really looks', () => {
    expect(artNotesOf(e)).toContain(`about ${Math.round(starWidth(e))} times as wide as our Sun`);
    expect(artNotesOf(h)).toContain('about twice as wide as our Sun');
    expect(Math.round(starWidth(h))).toBe(2);
    expect(artNotesOf(g)).toContain('about two and a half times as wide as our Sun');
    expect(near(starWidth(g), 0.5)).toBe(2.5);
    expect(artNotesOf(f)).toContain('about three times as wide as our Sun');
    expect(Math.round(starWidth(f))).toBe(3);
    expect(artNotesOf(b)).toContain(`about ${Math.round(starWidth(b))} times as wide as our Sun`);
  });

  it('say how big the neighbors really look', () => {
    expect(artNotesOf(h)).toContain('about twice as wide as they would look');
    expect(Math.round(ENLARGED)).toBe(2);
  });
});
