import type { Adventure } from '../adventure';

/** 55 Cancri e: heat that never stops, lava that rises, and a worm as big as a house. */
export const cancri55eAdventure: Adventure = {
  needs: {
    upgrade: 'heat-shield',
    why: 'Too hot for your suit! Build a heat shield in the workshop first.',
  },
  brief: {
    news: 'Climb faster than the lava',
    difficulty: 3,
  },
  mission: {
    title: 'Cool down the old pump',
    steps: [
      {
        do: 'collect',
        look: 'cooling-cell',
        spots: [{ x: 3510, y: 210 }, { x: 3238 }, { x: 6265 }],
        text: 'Find 3 cooling cells',
        radio:
          'The old pump of this lava sea needs three cooling cells. Rest in the shade, and never stop on thin crust!',
      },
      {
        do: 'use',
        look: 'pump',
        at: { x: 3790 },
        seconds: 1.2,
        hint: 'Hold to cool it down',
        text: 'Bring the cooling cells to the pump',
        radio: 'That is all of them! The pump stands on the right shore of the lava sea.',
      },
      {
        do: 'reach',
        place: 'Lookout',
        x: 3835,
        y: 330,
        flood: { from: 790, to: 400, seconds: 13 },
        text: 'Climb up to the lookout!',
        radio: 'It runs! And it pushes all the lava up! Climb!',
      },
      {
        do: 'calm',
        text: 'Calm the furnace worm',
        radio:
          'The lava sinks. But something big is digging next to me! When the ground shakes, step aside.',
      },
    ],
    reward: 10,
    swift: 250,
    thanks: 'What a gentle giant! The lava sea is calm, and I think the worm likes you.',
  },
  shards: [
    { x: 140 }, { x: 1040 }, { x: 1360 }, { x: 1520 }, { x: 1840 }, { x: 1960 }, { x: 2220 },
    // The dream stairs down from the plateau.
    { x: 2335, y: 500 }, { x: 2435, y: 460 }, { x: 2540, y: 420 },
    // The lava sea, and high above it.
    { x: 2640 }, { x: 2800 }, { x: 3070 }, { x: 3397 }, { x: 3557 }, { x: 3605, y: 250 },
    // Over the big hill to the far end.
    { x: 4390 }, { x: 5008 }, { x: 5650 }, { x: 6050 },
  ],
  creatures: [
    { kind: 'leaper', pool: 1 },
    { kind: 'leaper', pool: 3 },
    { kind: 'moth', x: 2480, y: 270 },
    { kind: 'moth', x: 5000, y: 430 },
    { kind: 'crawler', roams: { from: 5890, to: 6130 } },
  ],
  phantoms: [
    { x: 2300, y: 500, width: 70 },
    { x: 2400, y: 460, width: 70 },
    { x: 2500, y: 420, width: 80 },
    { x: 3660, y: 290, width: 70 },
    { x: 3570, y: 250, width: 70 },
    { x: 3470, y: 210, width: 80 },
  ],
  phantomWalls: [{ x: 6170, width: 40, height: 170 }],
  // Thin crust on three of the pools.
  brittle: [
    { x: 2690, y: 690, width: 55 },
    { x: 4900, y: 690, width: 55 },
    { x: 5060, y: 690, width: 55 },
  ],
  guardian: {
    look: 'worm',
    name: 'Furnace worm',
    arena: { from: 680, to: 1455 },
    home: 800,
    rounds: [['dive'], ['dive', 'dive'], ['rain', 'dive', 'dive']],
  },
  roofs: [],
  winds: [],
  dangers: [
    {
      name: 'The heat',
      tag: 'measured',
      text: 'The side that faces the star was measured at roughly 1,500 °C. No real suit could stand that. Ours has a heat shield and a lot of optimism.',
      sources: ['hu2024'],
    },
    {
      name: 'Rising lava',
      tag: 'imagined',
      text: 'A sea of melted rock is a good guess here. That it rises when somebody starts a pump is our own idea.',
      sources: [],
    },
    {
      name: 'Lava leapers',
      tag: 'imagined',
      text: 'We made them up. They jump out of the lava like fish. Wait until one falls back in, and go.',
      sources: [],
    },
    {
      name: 'Thin crust',
      tag: 'imagined',
      text: 'Some pools have a skin of cooled lava. It holds you for one step or two, so keep walking.',
      sources: [],
    },
    {
      name: 'The furnace worm',
      tag: 'imagined',
      text: 'It digs itself in and comes up right below you. When it has shaken itself dizzy, a pulse calms it down.',
      sources: [],
    },
  ],
};
