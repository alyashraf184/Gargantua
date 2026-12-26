import type { FlightPlan } from '../flight';

/** The way to HD 189733 b: along the gas that this planet really loses. */
export const hd189733bFlight: FlightPlan = {
  title: 'The leaking planet',
  pace: 1.1,
  legs: [
    {
      radio: 'Steer against the streams of gas! The planet is leaking.',
      parts: [
        { kind: 'streams', count: 4, push: 215, shard: true },
        { kind: 'comets', count: 3, apart: 440 },
        { kind: 'rocks', length: 1150, density: 6, sizes: ['small', 'medium'], drift: 0.4, shard: true },
      ],
    },
    {
      radio: 'Watch the gates! In this wind, even they cannot stand still.',
      parts: [
        { kind: 'gates', count: 4, gap: 232, swing: 75, shard: true },
        { kind: 'wall', shard: true, radio: 'Press R! Who builds walls in space?' },
      ],
    },
    {
      radio: 'Nearly there. Everything looks blue now, or is that only me?',
      parts: [
        { kind: 'rocks', length: 1250, density: 6, sizes: ['small', 'medium', 'large'], drift: -0.4, shard: true },
        { kind: 'tunnel', length: 1300, width: 186 },
        { kind: 'crumbs', shard: true, radio: 'Send out a pulse! Even the crumbs are blue.' },
      ],
    },
  ],
  arrival: 'I cannot find any ground! We land on that deck. Hold on tight.',
  notes: [
    {
      name: 'The leak',
      tag: 'measured',
      text: 'The star heats this planet so much that gas escapes into space. Astronomers have seen that about 1,000 tons get lost every second.',
      sources: ['lecavelier2012'],
    },
    {
      name: 'Streams that carry you',
      tag: 'imagined',
      text: 'The gas that escapes is very thin. It could never push a ship around like this.',
      sources: [],
    },
    {
      name: 'A long way',
      tag: 'measured',
      text: 'Light needs more than 64 years to get from this star to Earth.',
      sources: ['archiveHd189733'],
    },
  ],
};
