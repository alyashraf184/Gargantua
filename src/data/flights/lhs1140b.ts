import type { FlightPlan } from '../flight';

/** The way to LHS 1140 b: right through the belly of a whale made of stars. */
export const lhs1140bFlight: FlightPlan = {
  title: 'The belly of the whale',
  pace: 1.08,
  legs: [
    {
      radio: 'Star maps show a giant whale right here. I hope it is not hungry!',
      parts: [
        { kind: 'rocks', length: 1450, density: 6, sizes: ['small', 'medium', 'large'], drift: 0.3, shard: true },
        { kind: 'gates', count: 3, gap: 242, bite: 104, shard: true, radio: 'Aim for the gap! Is that its mouth?' },
      ],
    },
    {
      radio: 'Stay in the middle! We are inside the whale. Well, not really.',
      parts: [
        { kind: 'tunnel', length: 1900, width: 182, shard: true },
        { kind: 'jellies', count: 2 },
        { kind: 'crumbs', shard: true, radio: 'Quick, a pulse! I think it has to sneeze.' },
      ],
    },
    {
      radio: 'Out again! Look, a planet with one round eye. Maybe an ocean.',
      parts: [
        { kind: 'streams', count: 3, push: 205, shard: true },
        { kind: 'comets', count: 3, apart: 450 },
        { kind: 'gates', count: 3, gap: 226, swing: 52, shard: true },
      ],
    },
  ],
  arrival: 'Careful with your knees! Everything is almost twice as heavy down there.',
  notes: [
    {
      name: 'The whale',
      tag: 'imagined',
      text: 'On star maps, this planet really lies in a group of stars called Cetus, the whale. But nobody has to fly through a whale to get there. That was our idea.',
      sources: ['udemLhs1140'],
    },
    {
      name: 'A long way',
      tag: 'measured',
      text: 'Light needs almost 49 years to get from this star to Earth. So we always see it the way it was almost 49 years ago.',
      sources: ['archiveLhs1140'],
    },
  ],
};
