import type { Adventure } from '../adventure';

/** TRAPPIST-1 b: heat, quick flares, and giants that lend you their shade. */
export const trappist1bAdventure: Adventure = {
  brief: {
    news: 'Walk in shade that moves',
    difficulty: 3,
  },
  mission: {
    title: "Lima's sunshade",
    steps: [
      {
        do: 'collect',
        look: 'foil',
        spots: [{ x: 965 }, { x: 1290, y: 320 }, { x: 5310 }],
        way: { is: 'folded', hint: 'Send a pulse to unfold it' },
        text: 'Unfold 3 small sails with a pulse',
        radio:
          'The friendly giants with the big hats give shade.',
      },
      {
        do: 'use',
        look: 'sunshade',
        at: { x: 4170 },
        seconds: 2.4,
        hint: 'Hold to launch the big sail',
        text: 'Bring the sails to the launcher',
        radio: 'The launcher stands below the wide roof.',
      },
      {
        do: 'reach',
        place: 'Cave',
        x: 6190,
        sail: { width: 360, speed: 125 },
        skyfall: [{ from: 4640, to: 4980 }, { from: 5740, to: 5960 }],
        text: 'Stay in the shadow of the big sail!',
        radio:
          'Walk in the shadow of the sail!',
      },
    ],
    reward: 10,
    swift: 180,
  },
  shards: [
    // Behind the dream stone at the left end, and in the first crater.
    { x: 105 }, { x: 160 }, { x: 760 }, { x: 1060 },
    // The high table, and the dream stones above its steps.
    { x: 1305 }, { x: 1545 }, { x: 1700 }, { x: 1420, y: 404 }, { x: 2020 },
    // The way to the launcher.
    { x: 2600, y: 626, isFlying: true }, { x: 3105 }, { x: 3340, y: 626, isFlying: true }, { x: 3700 }, { x: 3930 },
    // The cracks, and the cave.
    { x: 4540, y: 626, isFlying: true }, { x: 4570 }, { x: 5070 }, { x: 5665, y: 626, isFlying: true }, { x: 5700 },
    { x: 6280 },
  ],
  creatures: [
    { kind: 'parasol', roams: { from: 660, to: 1190 } },
    { kind: 'parasol', roams: { from: 2880, to: 3400 } },
    { kind: 'parasol', roams: { from: 4640, to: 4960 } },
    { kind: 'wishling', roams: { from: 660, to: 1190 }, sleeps: 850 },
    { kind: 'wishling', roams: { from: 2880, to: 3400 } },
    { kind: 'wishling', roams: { from: 4640, to: 4960 } },
  ],
  phantoms: [
    { x: 1365, y: 404, width: 110 },
    { x: 1235, y: 320, width: 110 },
  ],
  phantomWalls: [
    { x: 200, width: 40, height: 340 },
    { x: 3770, width: 40, height: 340 },
  ],
  roofs: [],
  winds: [],
  flares: { first: 22, every: 22, from: 'right', slope: 4 },
  heat: 1.35,
  drizzle: [{ from: 1250, to: 2070 }, { from: 5150, to: 5960 }],
  dangers: [
    {
      name: 'The heat',
      tag: 'measured',
      text: 'The Webb telescope really measured an average of about 217 °C on the bright side. How quickly a suit gets hot is our guess.',
      sources: ['gillon2026'],
    },
    {
      name: 'Quick flares',
      tag: 'measured',
      text: 'Webb saw this star flare up while it watched the planets. This planet is so close that the light of a flare is about 6 times as strong as on planet e. Ours come much more often.',
      sources: ['howard2023', 'agol2021'],
    },
    {
      name: 'Falling stones',
      tag: 'theory',
      text: 'Without air, nothing slows down the small stones from space, just like on our Moon. We made them much bigger, so that you can see them coming.',
      sources: ['gillon2026', 'nasaMoonFacts'],
    },
    {
      name: 'Parasol giants',
      tag: 'imagined',
      text: 'We made them up. They walk slowly, hurt nobody, and give shade. A pulse scares them, and then they close their hats.',
      sources: [],
    },
    {
      name: 'Crawlers',
      tag: 'imagined',
      text: 'You know them from planet e. Here they wait for you below the shade, because they are clever.',
      sources: [],
    },
  ],
};
