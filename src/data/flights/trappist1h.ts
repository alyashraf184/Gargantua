import type { FlightPlan } from '../flight';

/** The way to TRAPPIST-1 h: ice that flies at you, and a flare to hide from. */
export const trappist1hFlight: FlightPlan = {
  title: 'The snowball fight',
  pace: 1.06,
  legs: [
    {
      radio: 'Watch for the dashed lines! Somebody is throwing snowballs.',
      parts: [
        { kind: 'comets', count: 3, apart: 560, shard: true },
        { kind: 'gates', count: 2, gap: 225, shard: true },
        {
          kind: 'comets',
          count: 3,
          apart: 430,
          radio: 'They fly tail first! The light of the star blows the tail away.',
        },
      ],
    },
    {
      radio: 'An ice cave! Stay in the middle, and breathe.',
      parts: [
        { kind: 'tunnel', length: 1700, width: 184, shard: true },
        { kind: 'flare', shard: true, radio: 'Flare! It is real, so R will not help. Hide behind a giant!' },
        { kind: 'rocks', length: 900, density: 7, sizes: ['small', 'medium'] },
      ],
    },
    {
      radio: 'The ice moves up and down here. So does my stomach.',
      parts: [
        { kind: 'gates', count: 3, gap: 230, swing: 42, shard: true },
        { kind: 'crumbs', shard: true },
        { kind: 'comets', count: 5, apart: 380 },
      ],
    },
  ],
  arrival: 'The farthest planet, and the quietest one. No more snowballs!',
  notes: [
    {
      name: 'Snowballs in space',
      tag: 'imagined',
      text: 'Nobody has seen comets at this star. We added them because they look good, and real ones never aim at anybody.',
      sources: [],
    },
    {
      name: 'Tail first',
      tag: 'measured',
      text: 'The light and the wind of a star push gas and dust away from a comet. So its tail points away from the star, even when the comet flies that way itself.',
      sources: ['nasaComets'],
    },
  ],
};
