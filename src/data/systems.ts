import type { StarSystem } from './types';

/**
 * Every star you can fly to.
 *
 * Their places on the map are chosen so that the trip of Lima is one big spiral: first
 * around TRAPPIST-1, and then around the spot that her last signal comes from.
 */
export const SYSTEMS: readonly StarSystem[] = [
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1',
    starTemperatureK: { value: 2566, source: 'agol2021' },
    starRadiusSuns: { value: 0.1192, source: 'agol2021' },
    distanceLightYears: { value: 40.5, source: 'archiveTrappist1' },
    planetsSource: 'agol2021',
    planets: [
      { name: 'b', orbitAu: 0.01154, radiusEarths: 1.116 },
      { name: 'c', orbitAu: 0.0158, radiusEarths: 1.097 },
      { name: 'd', orbitAu: 0.02227, radiusEarths: 0.788 },
      { name: 'e', orbitAu: 0.02925, radiusEarths: 0.92 },
      { name: 'f', orbitAu: 0.03849, radiusEarths: 1.045 },
      { name: 'g', orbitAu: 0.04683, radiusEarths: 1.129 },
      { name: 'h', orbitAu: 0.06189, radiusEarths: 0.755 },
    ],
    map: { x: 338, y: 306, angles: { e: 330, h: 24, g: 80, f: 170, b: 212 } },
  },
  {
    id: '55-cancri',
    name: '55 Cancri',
    starTemperatureK: { value: 5172, source: 'bourrier2018' },
    starRadiusSuns: { value: 0.943, source: 'bourrier2018' },
    distanceLightYears: { value: 41, source: 'archive55Cancri' },
    planetsSource: 'bourrier2018',
    planets: [{ name: 'e', orbitAu: 0.01544, radiusEarths: 1.875 }],
    map: { x: 706, y: 166, widest: 40, angles: { e: 30 } },
  },
  {
    id: 'lhs-1140',
    name: 'LHS 1140',
    starTemperatureK: { value: 3096, source: 'cadieux2024' },
    starRadiusSuns: { value: 0.2159, source: 'cadieux2024' },
    distanceLightYears: { value: 48.9, source: 'archiveLhs1140' },
    planetsSource: 'cadieux2024',
    planets: [
      { name: 'c', orbitAu: 0.027, radiusEarths: 1.272 },
      { name: 'b', orbitAu: 0.0946, radiusEarths: 1.73 },
    ],
    map: { x: 1160, y: 172, widest: 40, angles: { b: 158 } },
  },
  {
    id: 'lp-791-18',
    name: 'LP 791-18',
    starTemperatureK: { value: 2960, source: 'archiveLp79118' },
    starRadiusSuns: { value: 0.182, source: 'archiveLp79118' },
    distanceLightYears: { value: 86.4, source: 'archiveLp79118' },
    planetsSource: 'archiveLp79118',
    planets: [
      { name: 'b', orbitAu: 0.00978, radiusEarths: 1.212 },
      { name: 'd', orbitAu: 0.01992, radiusEarths: 1.032 },
      { name: 'c', orbitAu: 0.02961, radiusEarths: 2.488 },
    ],
    map: { x: 1150, y: 406, widest: 45, angles: { d: 200 } },
  },
  {
    id: 'hd-189733',
    name: 'HD 189733',
    starTemperatureK: { value: 5052, source: 'archiveHd189733' },
    starRadiusSuns: { value: 0.75, source: 'archiveHd189733' },
    distanceLightYears: { value: 64.5, source: 'archiveHd189733' },
    planetsSource: 'archiveHd189733',
    planets: [{ name: 'b', orbitAu: 0.03126, radiusEarths: 12.666 }],
    map: { x: 714, y: 414, widest: 30, angles: { b: 342 } },
  },
];
