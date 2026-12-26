import type { FlightPlan } from '../flight';

/** The way to TRAPPIST-1 g: streams that push the ship around, a first taste of the storm. */
export const trappist1gFlight: FlightPlan = {
  title: 'The windy way',
  pace: 1.04,
  legs: [
    {
      radio: 'Steer against the arrows! It gets windy out here.',
      parts: [
        { kind: 'streams', count: 3, push: 150, shard: true },
        { kind: 'gates', count: 2, gap: 230, shard: true },
      ],
    },
    {
      radio: 'The next streams are stronger. Every rock here has lost against them.',
      parts: [
        { kind: 'rocks', length: 1300, density: 6.5, sizes: ['small', 'medium'], drift: -0.35 },
        { kind: 'streams', count: 3, push: 195, shard: true },
        { kind: 'crumbs', shard: true },
      ],
    },
    {
      radio: 'I see the planet. It looks like somebody stirred it with a spoon.',
      parts: [
        { kind: 'tunnel', length: 1300, width: 190, shard: true },
        { kind: 'streams', count: 2, push: 205 },
        { kind: 'gates', count: 2, gap: 230, swing: 44, shard: true },
      ],
    },
  ],
  arrival: 'Here we are! Better tie your boots twice down there.',
  notes: [
    {
      name: 'Star wind',
      tag: 'imagined',
      text: 'Our Sun really blows a stream of hot, thin gas into space. But it is much too thin to push a ship around, so we made ours a lot stronger.',
      sources: ['nasaSunFacts'],
    },
  ],
};
