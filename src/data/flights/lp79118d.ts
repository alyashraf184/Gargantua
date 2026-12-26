import type { FlightPlan } from '../flight';

/** The way to LP 791-18 d: through a cup made of stars, and somebody has knocked it over. */
export const lp79118dFlight: FlightPlan = {
  title: 'A storm in a cup',
  pace: 1.1,
  legs: [
    {
      radio: 'Star maps show a cup right here. Somebody has knocked it over!',
      parts: [
        { kind: 'streams', count: 3, push: 205, shard: true },
        { kind: 'rocks', length: 1350, density: 6, sizes: ['small', 'medium', 'large'], drift: -0.35, shard: true },
      ],
    },
    {
      radio: 'These gates sway up and down. Something heavy keeps pulling at them.',
      parts: [
        { kind: 'gates', count: 4, gap: 234, swing: 60, shard: true },
        { kind: 'comets', count: 3, apart: 440 },
        { kind: 'crumbs', shard: true, radio: 'Send out a pulse! Crumbs, crumbs, crumbs.' },
      ],
    },
    {
      radio: 'Watch out, stones with fire inside! I think I know who throws them.',
      parts: [
        { kind: 'rocks', length: 1300, density: 6, sizes: ['small', 'medium'], drift: 0.45, shard: true },
        { kind: 'tunnel', length: 1400, width: 184 },
        { kind: 'wall', shard: true, radio: 'A wall! But is it really there? Press R.' },
      ],
    },
  ],
  arrival: 'Down there, the ground grumbles. When it does, look for a roof!',
  notes: [
    {
      name: 'The cup',
      tag: 'imagined',
      text: 'On star maps, this planet really lies in a group of stars called Crater, the cup. But nobody has ever spilled it, and the streams are our idea.',
      sources: ['nasaLp79118'],
    },
    {
      name: 'Stones with fire inside',
      tag: 'imagined',
      text: 'Volcanoes throw out glowing stones, but they fall down again soon. Ours fly through space, because it looks great.',
      sources: [],
    },
    {
      name: 'A long way',
      tag: 'measured',
      text: 'Light needs about 86 years to get from this star to Earth. Many grandparents are younger than the light that we see from it.',
      sources: ['archiveLp79118'],
    },
  ],
};
