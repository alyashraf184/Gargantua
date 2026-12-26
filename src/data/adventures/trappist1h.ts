import type { Adventure } from '../adventure';

/** TRAPPIST-1 h: geysers that throw you up, ice that does not hold, and a big sleeper. */
export const trappist1hAdventure: Adventure = {
  brief: {
    news: 'Ride geysers, and meet a guardian',
    difficulty: 3,
  },
  mission: {
    title: 'The sleeping telescope',
    steps: [
      {
        do: 'collect',
        look: 'mirror',
        spots: [{ x: 1015, y: 640 }, { x: 3910, y: 400 }, { x: 5972, y: 800 }],
        text: 'Find the 3 golden mirrors',
        radio:
          'An old telescope has lost its three mirrors. One is right above us. Step on the geyser when it bubbles!',
      },
      {
        do: 'use',
        look: 'telescope',
        at: { x: 6720 },
        seconds: 1.2,
        hint: 'Hold to put the mirrors in',
        text: 'Bring the mirrors to the telescope',
        radio: 'Three mirrors! The telescope is all the way to the right.',
      },
      {
        do: 'calm',
        text: 'Calm the guardian of the lake',
        radio:
          'It works! Oh. And that heap of ice on the lake just woke up. Dodge it until it gets dizzy!',
      },
    ],
    reward: 10,
    swift: 200,
    thanks: 'It was only grumpy because nobody ever says hello. And the telescope can see again!',
  },
  shards: [
    // Behind the dream stone at the left end.
    { x: 120 }, { x: 165 },
    // To the lake, and over the second gap.
    { x: 1240 }, { x: 1600, y: 1095 }, { x: 1850, y: 1095 }, { x: 2130, y: 790 }, { x: 2440 },
    { x: 3120 }, { x: 3495, y: 800 }, { x: 3765, y: 520 }, { x: 3610 },
    // Around the ice tower, and down in the pits.
    { x: 4170, y: 780 }, { x: 4185, y: 425 }, { x: 4815, y: 380 }, { x: 5065 }, { x: 5520 },
    // The canyon and the far end.
    { x: 5845, y: 1010 }, { x: 5860 }, { x: 6540, y: 740 }, { x: 6890 },
  ],
  creatures: [
    { kind: 'skater', roams: { from: 3850, to: 4260 } },
    { kind: 'skater', roams: { from: 4470, to: 4870 } },
    { kind: 'skater', roams: { from: 6370, to: 6650 } },
    { kind: 'moth', x: 2040, y: 560 },
    { kind: 'moth', x: 4740, y: 600 },
    { kind: 'moth', x: 5730, y: 560 },
  ],
  phantoms: [
    { x: 950, y: 640, width: 120 },
    { x: 2080, y: 790, width: 100 },
    { x: 3850, y: 400, width: 120 },
    { x: 4770, y: 380, width: 90 },
    { x: 5915, y: 800, width: 115 },
    { x: 6480, y: 740, width: 120 },
  ],
  phantomWalls: [{ x: 205, width: 40, height: 340 }],
  brittle: [
    // A staircase over the second wide gap.
    { x: 3450, y: 800, width: 90 },
    { x: 3590, y: 660, width: 90 },
    { x: 3720, y: 520, width: 90 },
    // A bridge over the first pit. Run!
    { x: 4904, y: 950, width: 76 },
    { x: 4986, y: 950, width: 76 },
    { x: 5068, y: 950, width: 76 },
    { x: 5150, y: 950, width: 76 },
  ],
  geysers: [
    { x: 860, height: 400, first: 5, every: 4 },
    { x: 1725, height: 430, first: 3, every: 4 },
    { x: 5972, height: 620, first: 4, every: 4 },
  ],
  guardian: {
    look: 'turtle',
    name: 'Glacier turtle',
    arena: { from: 2380, to: 3180 },
    home: 2560,
    rounds: [['slam'], ['slam', 'slam'], ['rain', 'slam', 'slam']],
  },
  roofs: [],
  winds: [],
  dangers: [
    {
      name: 'No wind',
      tag: 'theory',
      text: 'The Webb telescope has not found any air here so far. Without air there is no wind, so your jumps belong to you alone.',
      sources: ['peacock2026'],
    },
    {
      name: 'Geysers',
      tag: 'imagined',
      text: 'Nobody has seen one here. We borrowed them from Enceladus, a moon of Saturn. They bubble first, and then they throw you high up.',
      sources: ['nasaEnceladus'],
    },
    {
      name: 'Thin ice',
      tag: 'imagined',
      text: 'It cracks under your boots and falls a moment later. Then it grows back, which real ice would not do.',
      sources: [],
    },
    {
      name: 'Curling skaters',
      tag: 'imagined',
      text: 'We made them up. They roll into a ball and slide at you like a curling stone. Jump over them.',
      sources: [],
    },
    {
      name: 'The glacier turtle',
      tag: 'imagined',
      text: 'It carries a small glacier on its back and hates being woken up. After its big jumps it gets dizzy, and then a pulse calms it down.',
      sources: [],
    },
  ],
};
