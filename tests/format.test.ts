import { describe, expect, it } from 'vitest';
import { planetById, systemOf } from '../src/data/planets';
import {
  clockText,
  formatCelsius,
  formatDistance,
  formatFahrenheit,
  formatGravity,
  formatKelvin,
  formatNumber,
  formatTimesEarth,
  formatWeight,
  formatYear,
} from '../src/logic/format';
import { gravityOf } from './helpers';

describe('numbers', () => {
  it('adds commas and drops zeros at the end', () => {
    expect(formatNumber(1234.5, 1)).toBe('1,234.5');
    expect(formatNumber(2.5, 3)).toBe('2.5');
    expect(formatNumber(41)).toBe('41');
  });

  it('compares with Earth', () => {
    expect(formatTimesEarth(0.692)).toBe('0.692 × Earth');
    expect(formatTimesEarth(2.2727, 2)).toBe('2.27 × Earth');
  });

  it('never shows a minus zero', () => {
    expect(formatNumber(-0.4)).toBe('0');
  });
});

describe('temperatures', () => {
  it('shows the same temperature in three units', () => {
    expect(formatKelvin(249.7)).toBe('250 K');
    expect(formatCelsius(249.7)).toBe('−23 °C');
    expect(formatFahrenheit(249.7)).toBe('−10 °F');
  });

  it('agrees with two temperatures everyone knows', () => {
    expect(formatCelsius(273.15)).toBe('0 °C');
    expect(formatFahrenheit(373.15)).toBe('212 °F');
  });

  it('does not pretend that a lava planet is known to the exact degree', () => {
    expect(formatCelsius(1800)).toBe('1,530 °C');
    expect(formatFahrenheit(1800)).toBe('2,780 °F');
    expect(formatKelvin(1796)).toBe('1,800 K');
  });
});

describe('years', () => {
  it('uses hours for a year shorter than two days', () => {
    expect(formatYear(0.7365)).toBe('17.7 hours');
  });

  it('uses days for everything else', () => {
    expect(formatYear(6.101)).toBe('6.1 days');
    expect(formatYear(18.773)).toBe('18.8 days');
  });
});

describe('the numbers in the logbook', () => {
  it('shows the gravity we calculated', () => {
    expect(formatGravity(gravityOf(planetById('trappist-1e')))).toBe('0.82 g');
    expect(formatGravity(gravityOf(planetById('trappist-1h')))).toBe('0.57 g');
    expect(formatGravity(gravityOf(planetById('55-cancri-e')))).toBe('2.27 g');
  });

  it('shows weight as a share, or as "times" when it is a lot more', () => {
    const onE = formatWeight(gravityOf(planetById('trappist-1e')));
    const onTheFurnace = formatWeight(gravityOf(planetById('55-cancri-e')));
    expect(onE).toBe('82% of your weight on Earth');
    expect(onTheFurnace).toBe('2.3 times your weight on Earth');
  });

  it('rounds the distance to whole light-years', () => {
    const { distanceLightYears } = systemOf(planetById('trappist-1e'));
    expect(formatDistance(distanceLightYears.value)).toBe('about 41 light-years');
  });
});

describe('countdowns', () => {
  it('always shows two digits for the seconds', () => {
    expect([125, 75, 60, 59, 9, 0].map(clockText)).toEqual(['2:05', '1:15', '1:00', '0:59', '0:09', '0:00']);
  });
});
