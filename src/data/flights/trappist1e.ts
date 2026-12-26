import type { FlightPlan } from '../flight';

/** The way to TRAPPIST-1 e: a gentle belt of rocks that teaches how to fly. */
export const trappist1eFlight: FlightPlan = {
  title: 'The crumb belt',
  pace: 1,
  legs: [
    {
      radio: 'Fly around the rocks! You have the wheel. Please mind the paint.',
      parts: [
        { kind: 'rocks', length: 1700, density: 5, sizes: ['small', 'medium'], shard: true },
        { kind: 'gates', count: 2, gap: 300, shard: true },
        { kind: 'crumbs', shard: true, radio: 'A curtain of crumbs! Fly close, and press F.' },
      ],
    },
    {
      radio: 'One plate fixed! After a crash, we go on from here.',
      parts: [
        { kind: 'rocks', length: 1600, density: 4, sizes: ['small', 'medium', 'large'], shard: true },
        { kind: 'wall', shard: true, radio: 'No way through? Press R right before it.' },
        { kind: 'gates', count: 2, gap: 280 },
      ],
    },
    {
      radio: 'Almost there! I smell a sunset.',
      parts: [
        { kind: 'rocks', length: 1300, density: 4.5, sizes: ['small', 'medium', 'large'] },
        { kind: 'crumbs', radio: 'More crumbs! You know what to do.' },
        { kind: 'tunnel', length: 1500, width: 220, shard: true },
      ],
    },
  ],
  arrival: 'We are through! A whole world in the light of a red sun.',
  notes: [
    {
      name: 'The crumb belt',
      tag: 'imagined',
      text: 'We made up these rocks. The ALMA telescopes looked for a belt of dust around this star and found none.',
      sources: ['marino2020'],
    },
    {
      name: 'Real asteroid belts',
      tag: 'theory',
      text: 'Our own belt is almost empty. Asteroids wider than 1.6 km are about 3 million km apart there, almost 8 times as far as the Moon is from us.',
      sources: ['nasaDawn'],
    },
  ],
};
