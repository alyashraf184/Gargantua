import type { FlightPlan } from '../flight';

/** The way to TRAPPIST-1 b: closer and closer to a star that bursts again and again. */
export const trappist1bFlight: FlightPlan = {
  title: 'Into the fire',
  pace: 1.08,
  legs: [
    {
      radio: 'Hide behind big rocks when the star bursts! We fly right at it.',
      parts: [
        { kind: 'rocks', length: 1250, density: 7, sizes: ['small', 'medium', 'large'], shard: true },
        { kind: 'flare' },
        { kind: 'gates', count: 3, gap: 222, swing: 66, shard: true },
      ],
    },
    {
      radio: 'Steer against the star wind! It pushes the ship around.',
      parts: [
        { kind: 'streams', count: 3, push: 210, shard: true },
        { kind: 'rocks', length: 1000, density: 7, sizes: ['small', 'medium'], drift: 0.25 },
        { kind: 'crumbs', shard: true },
        { kind: 'flare', radio: 'Here it goes again! Find a big rock.' },
      ],
    },
    {
      radio: 'Watch the dashed lines! Comets love drama.',
      parts: [
        { kind: 'comets', count: 4, apart: 400 },
        { kind: 'wall', shard: true, radio: 'Press R! I bet this dead end is not real.' },
        { kind: 'gates', count: 3, gap: 220, bite: 104, shard: true },
      ],
    },
  ],
  arrival: 'Nice flying! It is hot down there, so look for shade first.',
  notes: [
    {
      name: 'Rocks in the shade',
      tag: 'imagined',
      text: 'Nobody has seen any rocks on the way to this planet. We put them there, because you need something to hide behind.',
      sources: [],
    },
    {
      name: 'Star wind',
      tag: 'imagined',
      text: 'You know it from planet g. The real one could never push your ship around like that.',
      sources: [],
    },
    {
      name: 'So many flares',
      tag: 'measured',
      text: 'The Webb telescope saw strong flares on this star about 3 to 4 times a day. We made them faster, or you would have to wait for hours.',
      sources: ['howard2023'],
    },
  ],
};
