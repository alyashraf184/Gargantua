import type { Adventure } from '../adventure';

/** TRAPPIST-1 e: the first adventure. It teaches one danger after the other. */
export const trappist1eAdventure: Adventure = {
  brief: {
    news: 'Stun crawlers, and hide from flares',
    difficulty: 2,
  },
  mission: {
    title: 'Wake up the weather station',
    steps: [
      {
        do: 'use',
        look: 'weather-station',
        at: { x: 4560 },
        seconds: 0.8,
        hint: 'Hold to take a look',
        text: 'Look at the old weather station',
        radio: 'Ship here! Something is blinking, far to the right. Could you take a look?',
      },
      {
        do: 'collect',
        look: 'power-cell',
        spots: [{ x: 170 }, { x: 1295, y: 215 }, { x: 5850 }],
        text: 'Find 3 power cells',
        radio:
          'A weather station without power! It needs three cells. One is down in the crystal hollow, and two are far to the left.',
      },
      {
        do: 'use',
        look: 'weather-station',
        at: { x: 4560 },
        seconds: 1.2,
        hint: 'Hold to repair',
        text: 'Bring the power cells to the station',
        radio: 'That is all of them! Back to the station.',
      },
      {
        do: 'use',
        look: 'antenna',
        at: { x: 6220 },
        seconds: 0.8,
        hint: 'Hold to switch it on',
        text: 'Switch on the antenna on the night side',
        radio: 'It runs! Now switch on its antenna, all the way to the right.',
      },
      {
        do: 'reach',
        place: 'Ship',
        x: 3060,
        within: 32,
        skyfall: [
          { from: 3300, to: 4680 },
          { from: 4870, to: 6000 },
        ],
        text: 'Run back to the ship!',
        radio: 'A giant flare! Run back to me!',
      },
    ],
    reward: 10,
    swift: 210,
    thanks: 'You made it! From now on, this station will warn everybody who comes here.',
  },
  shards: [
    // Right of the ship, up to the night side.
    { x: 3400 }, { x: 3660 }, { x: 3990 }, { x: 4330 }, { x: 4775, y: 690 }, { x: 4775 },
    { x: 5205, y: 670 }, { x: 5350, y: 565 }, { x: 5565, y: 795 }, { x: 5450 }, { x: 5700 },
    { x: 6130 },
    // Left of the ship, up to the bright edge.
    { x: 2680 }, { x: 2330 }, { x: 2005, y: 680 }, { x: 1640 }, { x: 1320 }, { x: 740 },
    { x: 1145, y: 325 }, { x: 125 },
  ],
  creatures: [
    { kind: 'crawler', roams: { from: 3330, to: 3560 } },
    { kind: 'crawler', roams: { from: 4450, to: 4685 } },
    { kind: 'crawler', roams: { from: 5330, to: 5890 } },
    { kind: 'crawler', roams: { from: 2270, to: 2740 } },
    { kind: 'moth', x: 4230, y: 480 },
    { kind: 'moth', x: 5130, y: 540 },
    { kind: 'moth', x: 1850, y: 560 },
    { kind: 'moth', x: 950, y: 215 },
  ],
  phantoms: [
    { x: 1090, y: 325, width: 110 },
    { x: 1235, y: 215, width: 120 },
    { x: 1960, y: 680, width: 90 },
    { x: 4735, y: 690, width: 80 },
    { x: 5160, y: 670, width: 90 },
    { x: 5300, y: 565, width: 100 },
  ],
  phantomWalls: [{ x: 270, width: 44, height: 260 }],
  roofs: [{ from: 3590, to: 3710 }],
  winds: [
    { from: 880, to: 1420, above: 460, push: 95 },
    { from: 3980, to: 4440, push: 80 },
  ],
  flares: { first: 40, every: 50, from: 'left', slope: 0.45 },
  dangers: [
    {
      name: 'Flares',
      tag: 'measured',
      text: 'This star really throws out sudden bursts of light. One team studied 42 of them. Hide in the shadow of a cliff.',
      sources: ['vida2017'],
    },
    {
      name: 'Wind',
      tag: 'theory',
      text: 'If there is air here, computer models predict strong winds that race around the planet.',
      sources: ['sergeev2022'],
    },
    {
      name: 'Dust crawlers',
      tag: 'imagined',
      text: 'We made them up. They feel your steps through the ground. When it shakes below you, jump away.',
      sources: [],
    },
    {
      name: 'Lamp moths',
      tag: 'imagined',
      text: 'We made them up, too. They fall in love with the light of your helmet and swoop down to it.',
      sources: [],
    },
    {
      name: 'Dream stones',
      tag: 'imagined',
      text: 'Platforms and walls that only exist in our heads. In Reality View they are gone.',
      sources: [],
    },
  ],
};
