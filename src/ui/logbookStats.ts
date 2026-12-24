import { systemOf } from '../data/planets';
import type { Planet, Tag, Temperature } from '../data/types';
import {
  formatCelsius,
  formatDistance,
  formatFahrenheit,
  formatGravity,
  formatKelvin,
  formatNumber,
  formatWeight,
  formatYear,
} from '../logic/format';
import { relativeGravity } from '../logic/gravity';

/** One number of the logbook, with everything needed to judge it. */
export interface Stat {
  label: string;
  value: string;
  /** The same thing in other units. */
  also?: string;
  /** What it means, in plain words. */
  notes: readonly string[];
  tag: Tag;
  /** A key from the SOURCES list. */
  source: string;
}

const ABOUT_TEMPERATURE: Readonly<Record<Temperature['kind'], { tag: Tag; note: string }>> = {
  // An estimate that leaves something out is not a measurement, so it does not
  // get to wear the MEASURED tag.
  equilibrium: {
    tag: 'theory',
    note: 'This is an estimate called the equilibrium temperature. It only counts the light from the star and ignores any air, so it is not the temperature of the ground.',
  },
  dayside: {
    tag: 'measured',
    note: 'The side that faces the star glows, and this is how hot that glow looks to a space telescope far away. Nobody has held a thermometer to the ground.',
  },
};

export function statsFor(planet: Planet): Stat[] {
  const { massEarths, radiusEarths, yearDays, temperature } = planet;
  const { name: starName, starTemperatureK, distanceLightYears } = systemOf(planet);
  const gravity = relativeGravity(massEarths.value, radiusEarths.value);
  const aboutTemperature = ABOUT_TEMPERATURE[temperature.kind];

  return [
    {
      label: 'Gravity',
      value: formatGravity(gravity),
      notes: [
        `Earth pulls with 1 g. Here you would have ${formatWeight(gravity)}. We calculated this from the mass and the radius below.`,
      ],
      tag: 'measured',
      source: massEarths.source,
    },
    {
      label: 'Mass',
      value: `${formatNumber(massEarths.value, 3)} × Earth`,
      notes: ['How much stuff the planet is made of.'],
      tag: 'measured',
      source: massEarths.source,
    },
    {
      label: 'Radius',
      value: `${formatNumber(radiusEarths.value, 3)} × Earth`,
      notes: ['The way from the center to the ground.'],
      tag: 'measured',
      source: radiusEarths.source,
    },
    {
      label: 'Year',
      value: formatYear(yearDays.value),
      notes: ['One full trip around its star.'],
      tag: 'measured',
      source: yearDays.source,
    },
    {
      label: temperature.kind === 'dayside' ? 'Temperature, day side' : 'Temperature, estimated',
      value: formatCelsius(temperature.value),
      also: `${formatFahrenheit(temperature.value)}, ${formatKelvin(temperature.value)}`,
      notes: [aboutTemperature.note, temperature.note].filter((note) => note !== ''),
      tag: aboutTemperature.tag,
      source: temperature.source,
    },
    {
      label: `Its star, ${starName}`,
      value: formatCelsius(starTemperatureK.value),
      also: `${formatFahrenheit(starTemperatureK.value)}, ${formatKelvin(starTemperatureK.value)}`,
      notes: ['How hot the glowing surface of the star is.'],
      tag: 'measured',
      source: starTemperatureK.source,
    },
    {
      label: 'Distance from us',
      value: formatDistance(distanceLightYears.value),
      notes: ['A light-year is how far light flies in a year, and nothing is faster.'],
      tag: 'measured',
      source: distanceLightYears.source,
    },
  ];
}
