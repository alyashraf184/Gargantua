import type { Adventure } from '../adventure';

/** TRAPPIST-1 g: rising air, and big gusts that carry you over canyons. */
export const trappist1gAdventure: Adventure = {
  brief: {
    news: 'Jump with the storm',
    difficulty: 2,
  },
  mission: {
    title: 'The stubborn windmill',
    steps: [
      {
        do: 'collect',
        look: 'blade',
        spots: [{ x: 1395 }, { x: 3755, y: 400 }, { x: 7000 }],
        text: 'Find the 3 windmill blades',
        radio:
          'The storm took all three blades of an old windmill. When a big gust comes, jump with it!',
      },
      {
        do: 'use',
        look: 'windmill',
        at: { x: 700 },
        seconds: 1.2,
        hint: 'Hold to put the blades on',
        text: 'Bring the blades to the windmill',
        radio: 'That is all of them! The windmill stands on the hill, far to the left.',
      },
      {
        do: 'reach',
        place: 'Cave',
        x: 4680,
        within: 30,
        gale: 250,
        skyfall: [{ from: 1900, to: 2540 }, { from: 2800, to: 3700 }],
        text: 'Ride the storm to the cave!',
        radio:
          'It turns! And the storm is awake. Run with the wind, and jump!',
      },
    ],
    reward: 10,
    swift: 260,
    thanks: 'What a ride! And look at the windmill. It has never been so happy.',
  },
  shards: [
    // Behind the dream stone at the left end, and above the windmill.
    { x: 130 }, { x: 180 }, { x: 640, y: 846 }, { x: 800, y: 760 },
    // The first canyon. One of them floats in the rising air.
    { x: 1290, y: 1080 }, { x: 1610 }, { x: 1450, y: 860, isFlying: true },
    // The open land and the wind tower.
    { x: 2145, y: 912 }, { x: 2820 }, { x: 3110, y: 736 }, { x: 3110, y: 560 }, { x: 3610, y: 600, isFlying: true },
    // The second canyon. Fly!
    { x: 4090, y: 850, isFlying: true }, { x: 4190, y: 870, isFlying: true }, { x: 4270, y: 1080 },
    // The cave, and the way to the terrace.
    { x: 4740 }, { x: 5900 }, { x: 6500 }, { x: 6720, y: 832 }, { x: 7280 },
  ],
  creatures: [
    { kind: 'tumbler', roams: { from: 1880, to: 2380 } },
    { kind: 'tumbler', roams: { from: 2480, to: 3020 } },
    { kind: 'tumbler', roams: { from: 3090, to: 3700 } },
    { kind: 'tumbler', roams: { from: 5700, to: 6190 } },
    { kind: 'crawler', roams: { from: 1890, to: 2300 } },
    { kind: 'crawler', roams: { from: 3120, to: 3560 } },
    { kind: 'crawler', roams: { from: 5800, to: 6180 } },
    { kind: 'crawler', roams: { from: 2560, to: 2960 } },
    // One at the windmill, one above the tower, and one that thinks the tree is hers.
    { kind: 'moth', x: 880, y: 610 },
    { kind: 'moth', x: 1480, y: 600 },
    { kind: 'moth', x: 2400, y: 640 },
    { kind: 'moth', x: 3290, y: 270 },
    { kind: 'moth', x: 4690, y: 600 },
    { kind: 'moth', x: 5700, y: 620 },
    { kind: 'moth', x: 6540, y: 660 },
    { kind: 'moth', x: 7090, y: 470 },
  ],
  phantoms: [
    { x: 590, y: 846, width: 100 },
    { x: 750, y: 760, width: 100 },
    { x: 2090, y: 912, width: 110 },
    { x: 3700, y: 400, width: 110 },
  ],
  phantomWalls: [{ x: 235, width: 40, height: 340 }],
  roofs: [{ from: 4570, to: 4800 }],
  winds: [{ from: 520, to: 1250, push: 60 }],
  updrafts: [
    { x: 1450, width: 170, top: 760 },
    { x: 3610, width: 130, top: 370 },
  ],
  storm: { first: 12, every: 11, push: 260, socks: [1205, 3850] },
  dangers: [
    {
      name: 'The big gusts',
      tag: 'theory',
      text: 'Nobody has measured wind here. But if there is air, computer models expect strong winds. Ours comes in gusts that you can ride. Under a roof you do not feel it.',
      sources: ['turbet2018', 'sergeev2022'],
    },
    {
      name: 'Rising air',
      tag: 'imagined',
      text: 'On Earth, birds and gliders ride on warm air that rises. Ours is strong enough for a person in a space suit, so we call it imagined.',
      sources: [],
    },
    {
      name: 'Storm tumblers',
      tag: 'imagined',
      text: 'We made them up. When a gust comes, they roll themselves up and let it carry them. Jump over them, or stun them.',
      sources: [],
    },
    {
      name: 'Crawlers and moths',
      tag: 'imagined',
      text: 'You know both of them from planet e. The ones here dig through frost, and fly in any wind.',
      sources: [],
    },
  ],
};
