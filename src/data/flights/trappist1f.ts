import type { FlightPlan } from '../flight';

/** The way to TRAPPIST-1 f: doors of ice that open and close like a mouth. */
export const trappist1fFlight: FlightPlan = {
  title: 'The frozen doors',
  pace: 1.06,
  legs: [
    {
      radio: 'Aim for the gaps! They are wide open when you get there.',
      parts: [
        { kind: 'gates', count: 3, gap: 240, bite: 105, shard: true },
        { kind: 'rocks', length: 1100, density: 7, sizes: ['small', 'medium'], shard: true },
      ],
    },
    {
      radio: 'Jellies! They like you a bit too much. A pulse calms them.',
      parts: [
        { kind: 'jellies', count: 3, shard: true },
        { kind: 'tunnel', length: 1250, width: 186 },
        { kind: 'crumbs', shard: true, radio: 'Frozen drops, all the way up. One pulse, please!' },
      ],
    },
    {
      radio: 'There it is, all white. I wonder what it hides.',
      parts: [
        { kind: 'comets', count: 3, apart: 470 },
        { kind: 'gates', count: 4, gap: 242, bite: 110, shard: true },
        { kind: 'wall', shard: true, radio: 'Press R! This door never opens. But is it really there?' },
      ],
    },
  ],
  arrival: 'We made it! Take a deep breath. You will need it down there.',
  notes: [
    {
      name: 'Ice doors',
      tag: 'imagined',
      text: 'No ice in space opens and closes like a door. We made it up.',
      sources: [],
    },
    {
      name: 'Ice from an ocean',
      tag: 'measured',
      text: 'One of the rings around Saturn is made of ice from a hidden ocean. The small moon Enceladus sprays it into space, through cracks in its frozen shell.',
      sources: ['nasaEnceladus'],
    },
  ],
};
