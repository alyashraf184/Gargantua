import type { Adventure } from '../adventure';
import { FIRST_WORDS } from '../story';

/** TRAPPIST-1 e: the first adventure. It teaches one danger after the other. */
export const trappist1eAdventure: Adventure = {
  brief: {
    news: 'Meet wishlings, and hide from flares',
    difficulty: 2,
  },
  mission: {
    title: "Lima's weather station",
    steps: [
      {
        do: 'use',
        look: 'weather-station',
        at: { x: 4560 },
        hands: 'read',
        seconds: 1.6,
        hint: 'Hold to take a look',
        text: 'Go to the blinking light',
        radio: 'Far to the right, one of her machines is blinking!',
      },
      {
        do: 'collect',
        look: 'power-cell',
        // One behind a wall that is only a dream, and two that nobody can reach in one world alone.
        spots: [{ x: 170 }, { x: 1330, y: 165 }, { x: 5900, y: 570 }],
        text: 'Find 3 power cells',
        radio:
          'One is above the crystals, and two are far to the left.',
      },
      {
        do: 'use',
        look: 'weather-station',
        at: { x: 4560 },
        seconds: 2.6,
        hint: 'Hold to repair',
        text: 'Bring the power cells to the station',
        radio: 'That is all of them!',
      },
      {
        do: 'use',
        look: 'antenna',
        at: { x: 6220 },
        hands: 'pull',
        seconds: 1.4,
        hint: 'Hold to switch it on',
        text: 'Switch on the antenna on the night side',
        radio: 'It is all the way to the right.',
        hears: FIRST_WORDS,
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
        radio: 'A giant flare is coming, so run!',
      },
    ],
    reward: 10,
    swift: 210,
  },
  shards: [
    // Right of the ship, up to the night side.
    { x: 3400 }, { x: 3660 }, { x: 3990 }, { x: 4330 }, { x: 4775, y: 690 }, { x: 4775 },
    { x: 5205, y: 670 }, { x: 5350, y: 565 }, { x: 5565, y: 795 }, { x: 5450 }, { x: 5700 },
    { x: 6130 },
    // Left of the ship, up to the bright edge.
    { x: 2505, y: 556 }, { x: 2330 }, { x: 2005, y: 680 }, { x: 1640 }, { x: 1320 }, { x: 740 },
    { x: 1145, y: 325 }, { x: 125 },
  ],
  creatures: [
    { kind: 'wishling', roams: { from: 3330, to: 3560 }, sleeps: 3395 },
    { kind: 'wishling', roams: { from: 4340, to: 4490 }, sleeps: 4415 },
    { kind: 'wishling', roams: { from: 5330, to: 5890 }, sleeps: 5770 },
    { kind: 'wishling', roams: { from: 2270, to: 2740 }, sleeps: 2640 },
    { kind: 'moth', x: 4230, y: 480 },
    { kind: 'moth', x: 5130, y: 540 },
    { kind: 'moth', x: 1850, y: 560 },
    { kind: 'moth', x: 950, y: 215 },
  ],
  hasStrongMoths: true,
  isLookFree: true,
  phantoms: [
    { x: 1090, y: 325, width: 110 },
    // Right below the top of the orbit. Only the golden path leads up here.
    { x: 1270, y: 165, width: 120 },
    { x: 1960, y: 680, width: 90 },
    { x: 4735, y: 690, width: 80 },
    { x: 5160, y: 670, width: 90 },
    { x: 5300, y: 565, width: 100 },
    // At the other end of the golden path over the crystals.
    { x: 5840, y: 570, width: 120 },
    // Two steps up to the path that leads back to the stepped hill.
    { x: 2580, y: 650, width: 90 },
    { x: 2450, y: 556, width: 110 },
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
      name: 'Wishlings',
      tag: 'imagined',
      text: 'We made them up. They want a hug, but they burst with joy. A pulse blows their seeds away, and you can fly with them.',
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
