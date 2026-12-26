import type { FlightPlan } from '../flight';

/** The way to 55 Cancri e: hot rocks that fly across, and creatures that love warm engines. */
export const cancri55eFlight: FlightPlan = {
  title: 'Sparks',
  pace: 1.1,
  legs: [
    {
      radio: 'These rocks fly across! Look where they are going, not where they are.',
      parts: [
        { kind: 'rocks', length: 1700, density: 6, sizes: ['small', 'medium'], drift: 0.3, shard: true },
        { kind: 'gates', count: 3, gap: 220, swing: 48, shard: true },
      ],
    },
    {
      radio: 'Space jellies! Send out a pulse before they hug our warm engine.',
      parts: [
        { kind: 'jellies', count: 2, shard: true },
        { kind: 'tunnel', length: 1600, width: 184, shard: true },
      ],
    },
    {
      radio: 'The last stretch. It has a bit of everything, like soup.',
      parts: [
        { kind: 'rocks', length: 1600, density: 6, sizes: ['small', 'medium', 'large'], drift: -0.3 },
        { kind: 'wall', shard: true },
        { kind: 'jellies', count: 2 },
        { kind: 'crumbs', shard: true },
      ],
    },
  ],
  arrival: 'Welcome to the oven. I turned the cooling all the way up.',
  notes: [
    {
      name: 'Space jellies',
      tag: 'imagined',
      text: 'We made them up, and the hot rocks as well. So far, nobody has found anything alive out there.',
      sources: [],
    },
  ],
};
