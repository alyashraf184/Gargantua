import type { Adventure } from '../adventure';

/** LP 791-18 d: a volcano with a rhythm, chimneys that lift you, and a wall of ash. */
export const lp79118dAdventure: Adventure = {
  brief: {
    news: 'Fly up the chimneys of a volcano',
    difficulty: 4,
  },
  mission: {
    title: 'The big ear',
    steps: [
      {
        do: 'collect',
        look: 'horn',
        spots: [{ x: 1870, y: 400 }, { x: 3360 }, { x: 2650, y: 420 }],
        text: 'Find the 3 listening horns',
        radio:
          'An old machine has lost its three horns! When the ground rumbles, find a roof. And when a chimney blows, jump in!',
      },
      {
        do: 'calm',
        text: 'Calm the ash ram',
        radio:
          'All three! The machine is to the right. Oh, and somebody with horns lives there. Jump over him!',
      },
      {
        do: 'use',
        look: 'seismograph',
        at: { x: 5690 },
        seconds: 1.2,
        hint: 'Hold to put the horns on',
        text: 'Put the horns on the machine',
        radio: 'He only wanted to play! Now let us hear what this planet has to say.',
      },
      {
        do: 'reach',
        place: 'Cave',
        x: 7880,
        chase: { with: 'ash', head: 640, speed: 150 },
        skyfall: [{ from: 6030, to: 6400 }, { from: 6600, to: 6960 }, { from: 7330, to: 7700 }],
        text: 'Outrun the ash!',
        radio:
          'A wall of ash! Run to the right! At the cliff, jump into the chimney!',
      },
    ],
    reward: 10,
    swift: 180,
    thanks: 'That was close! But now we will always hear it coming. Well, nearly always.',
  },
  shards: [
    // Up to the organ, and above the ship.
    { x: 120 }, { x: 385, y: 510 }, { x: 495, y: 480, isFlying: true }, { x: 700, y: 610 }, { x: 800, y: 540 },
    // The first chimney.
    { x: 1320 }, { x: 1660, y: 520, isFlying: true }, { x: 1830, y: 400 }, { x: 1900 },
    // The block of stone, and the creeks.
    { x: 2180 }, { x: 2610 }, { x: 2560, y: 480 }, { x: 3110 }, { x: 3630 },
    // The hill and the flat land.
    { x: 3900 }, { x: 4480 },
    // The climb, and behind the dream stone at the end.
    { x: 6245, y: 530 }, { x: 7065 }, { x: 7245 }, { x: 8090 },
  ],
  creatures: [
    { kind: 'leaper', pool: 0 },
    { kind: 'leaper', pool: 2 },
    { kind: 'crawler', roams: { from: 1550, to: 1930 } },
    { kind: 'crawler', roams: { from: 2110, to: 2340 } },
    { kind: 'moth', x: 1180, y: 480 },
    { kind: 'moth', x: 2300, y: 300 },
    { kind: 'moth', x: 3260, y: 470 },
    { kind: 'moth', x: 4060, y: 380 },
    { kind: 'moth', x: 7240, y: 170 },
  ],
  phantoms: [
    { x: 650, y: 610, width: 100 },
    { x: 750, y: 540, width: 100 },
    { x: 2510, y: 480, width: 100 },
    { x: 2610, y: 420, width: 90 },
  ],
  phantomWalls: [{ x: 8020, width: 40, height: 190 }],
  brittle: [{ x: 5900, y: 780, width: 110 }],
  guardian: {
    look: 'ram',
    name: 'Ash ram',
    arena: { from: 4720, to: 5560 },
    home: 5240,
    rounds: [['charge'], ['charge', 'rain'], ['charge', 'slam', 'charge']],
  },
  roofs: [],
  winds: [],
  updrafts: [
    { x: 495, width: 90, top: 360, isHot: true },
    { x: 1660, width: 96, top: 310, isHot: true },
    { x: 6500, width: 100, top: 300, isHot: true },
  ],
  volcano: { first: 14, every: 15 },
  dangers: [
    {
      name: 'Eruptions',
      tag: 'theory',
      text: 'This planet probably has a lot of heat inside, so volcanoes are a good guess. Ours erupts about twice a minute. No real volcano is that punctual.',
      sources: ['nasaLp79118', 'greklekMcKeon2025'],
    },
    {
      name: 'The wall of ash',
      tag: 'theory',
      text: 'On Earth, some eruptions send clouds of hot ash and rock down the mountain, often faster than 80 km/h. We made ours slower, so that you have a chance.',
      sources: ['usgsAshClouds'],
    },
    {
      name: 'Chimneys',
      tag: 'imagined',
      text: 'Hot gas really comes out of the ground near volcanoes. That it lifts a person in a space suit, and blows stones away, is our idea.',
      sources: [],
    },
    {
      name: 'Leapers, crawlers and moths',
      tag: 'imagined',
      text: 'We made up all of them. The leapers here like their lava with a bit of ash on top.',
      sources: [],
    },
    {
      name: 'The ash ram',
      tag: 'imagined',
      text: 'He is our invention. He runs with his head down, so he never sees who jumps over him.',
      sources: [],
    },
  ],
};
