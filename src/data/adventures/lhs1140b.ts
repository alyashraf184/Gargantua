import type { Adventure } from '../adventure';

/** LHS 1140 b: short jumps, cold water, and floes that dance. */
export const lhs1140bAdventure: Adventure = {
  brief: {
    news: 'Hop between drifting floes',
    difficulty: 3,
  },
  mission: {
    title: 'The lost song',
    steps: [
      {
        do: 'collect',
        look: 'bell',
        spots: [{ x: 2550 }, { x: 3815, y: 788 }, { x: 6575, y: 464 }],
        text: 'Find the 3 bells',
        radio:
          'The bell tower has lost its three bells! Hop from floe to floe when two of them meet. And stay out of the icy water!',
      },
      {
        do: 'use',
        look: 'bell-tower',
        at: { x: 4400 },
        seconds: 1.2,
        hint: 'Hold to hang up the bells',
        text: 'Bring the bells to the tower',
        radio: 'All three! The bell tower stands on the island in the middle.',
      },
      {
        do: 'calm',
        text: 'Calm the great ray',
        radio:
          'What a sound! Oh. Somebody was sleeping there. Watch the arrows, and get out of her way!',
      },
    ],
    reward: 14,
    swift: 260,
    thanks: 'She knows this song! Listen, she is humming along.',
  },
  shards: [
    // Behind the dream stone at the left end, and above the stone that sings.
    { x: 110 }, { x: 160 }, { x: 640 }, { x: 390, y: 608 },
    // The first water. Two of them hang where the floes meet, and one lies at the bottom.
    { x: 1350 }, { x: 1460 }, { x: 1808, y: 728, isFlying: true }, { x: 2191, y: 728, isFlying: true },
    // The coral island.
    { x: 2660 }, { x: 2710, y: 648 }, { x: 3110 },
    // The second water.
    { x: 3500 }, { x: 3795, y: 692 }, { x: 4160 },
    // The flat island, and the last water.
    { x: 4620 }, { x: 5210 }, { x: 5560 },
    // The ice on the right side.
    { x: 6150 }, { x: 6420, y: 602 }, { x: 7050 },
  ],
  creatures: [
    { kind: 'leaper', x: 1808 },
    { kind: 'leaper', x: 2191 },
    { kind: 'leaper', x: 3735 },
    { kind: 'leaper', x: 3895 },
    { kind: 'crawler', roams: { from: 2660, to: 3120 } },
    { kind: 'moth', x: 2320, y: 430 },
    { kind: 'moth', x: 4060, y: 440 },
    { kind: 'moth', x: 5780, y: 440 },
    { kind: 'skater', roams: { from: 6350, to: 6700 } },
  ],
  phantoms: [
    { x: 470, y: 654, width: 90 },
    { x: 340, y: 608, width: 100 },
    { x: 3620, y: 740, width: 90 },
    { x: 3750, y: 692, width: 90 },
  ],
  phantomWalls: [{ x: 235, width: 40, height: 340 }],
  brittle: [{ x: 3620, y: 788, width: 90 }],
  floes: [
    { y: 788, width: 130, stops: [1450, 1653] },
    { y: 788, width: 130, stops: [2036, 1833] },
    { y: 788, width: 130, stops: [2216, 2419] },
    { y: 788, width: 130, stops: [3300, 3440] },
    { y: 788, width: 130, stops: [3920, 4060] },
    { y: 788, width: 130, stops: [5570, 5860] },
  ],
  guardian: {
    look: 'ray',
    name: 'Great ray',
    arena: { from: 4500, to: 5320 },
    home: 4910,
    rounds: [['swoop'], ['swoop', 'slam'], ['swoop', 'swoop', 'slam']],
  },
  roofs: [],
  winds: [],
  dangers: [
    {
      name: 'Icy water',
      tag: 'theory',
      text: 'If there is an ocean with ice around it, the water next to the ice is about as cold as ice. How quickly it gets through your suit is our guess.',
      sources: ['udemLhs1140'],
    },
    {
      name: 'Floes that dance',
      tag: 'imagined',
      text: 'Real floes drift wherever the wind and the water push them. Ours go back and forth, all at the same time, so that you can learn their rhythm.',
      sources: [],
    },
    {
      name: 'Leapers',
      tag: 'imagined',
      text: 'We made them up. When bubbles rise between two floes, wait. Somebody is about to jump out.',
      sources: [],
    },
    {
      name: 'The great ray',
      tag: 'imagined',
      text: 'She is our invention, too. She is not angry, she only wants to know who has rung her bells.',
      sources: [],
    },
  ],
};
