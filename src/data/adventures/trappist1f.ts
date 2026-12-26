import type { Adventure } from '../adventure';

/** TRAPPIST-1 f: dive under the ice, and be back before the air runs out. */
export const trappist1fAdventure: Adventure = {
  brief: {
    news: 'Swim, and watch your air',
    difficulty: 2,
  },
  mission: {
    title: 'The sunken lighthouse',
    steps: [
      {
        do: 'collect',
        look: 'lamp',
        spots: [{ x: 2180 }, { x: 3680 }, { x: 6100, y: 448 }],
        text: 'Find the 3 lamps',
        radio:
          'A lighthouse at the bottom of the sea, and its three lamps are gone! Dive in. Bubbles fill up your air.',
      },
      {
        do: 'use',
        look: 'lighthouse',
        at: { x: 3420 },
        seconds: 1.2,
        hint: 'Hold to put the lamps in',
        text: 'Bring the lamps to the lighthouse',
        radio: 'That is all of them! The lighthouse is in the deepest part. Take a deep breath first.',
      },
      {
        do: 'reach',
        place: 'Shore',
        x: 5390,
        chase: { with: 'frost', head: 560, speed: 112 },
        text: 'Swim to the last hole!',
        radio:
          'It shines! But the water is freezing! Swim to the right, quick!',
      },
    ],
    reward: 10,
    swift: 170,
    thanks: 'That was cool. I mean, really cold! From now on, everybody down there can find the way home.',
  },
  shards: [
    // Behind the dream stone at the left end, on the hill, and above it.
    { x: 130 }, { x: 180 }, { x: 660 }, { x: 520, y: 556 },
    // Down into the first hole. Swim through them!
    { x: 1500, y: 960, isFlying: true }, { x: 1600, y: 1060, isFlying: true }, { x: 1700 },
    { x: 2100, y: 800 }, { x: 2180, y: 1120 },
    // The deep.
    { x: 2660 }, { x: 3135, y: 1250 }, { x: 3500, y: 800 }, { x: 3680, y: 1330 }, { x: 4150, y: 1560 },
    // The garden, and the roof above it.
    { x: 4280 }, { x: 4820 }, { x: 4600, y: 1130 },
    // The ice on the right side.
    { x: 5180, y: 1040, isFlying: true }, { x: 5820, y: 536 }, { x: 6440 },
  ],
  creatures: [
    { kind: 'crawler', roams: { from: 560, to: 900 } },
    { kind: 'skater', roams: { from: 5640, to: 6420 } },
    { kind: 'moth', x: 760, y: 420 },
    { kind: 'moth', x: 2250, y: 520 },
    { kind: 'moth', x: 3420, y: 520 },
    { kind: 'moth', x: 6060, y: 210 },
    // Lamps that nobody has to switch on. They sting.
    { kind: 'lantern', x: 2260, y: 1055, range: 34 },
    { kind: 'lantern', x: 2620, y: 1180, range: 170 },
    { kind: 'lantern', x: 2990, y: 1240, range: 130 },
    { kind: 'lantern', x: 3300, y: 1400, range: 230 },
    { kind: 'lantern', x: 3480, y: 1240, range: 150 },
    { kind: 'lantern', x: 3860, y: 1300, range: 190 },
    { kind: 'lantern', x: 4460, y: 1066, range: 34 },
    { kind: 'lantern', x: 5130, y: 1120, range: 130 },
    { kind: 'eel', x: 2480, y: 1500, facing: 1 },
    { kind: 'eel', x: 3560, y: 1390, facing: -1 },
    { kind: 'eel', x: 4200, y: 1640, facing: -1 },
  ],
  phantoms: [
    { x: 620, y: 640, width: 90 },
    { x: 470, y: 556, width: 100 },
  ],
  phantomWalls: [{ x: 235, width: 40, height: 340 }],
  brittle: [
    { x: 2450, y: 800, width: 90 },
    { x: 2580, y: 800, width: 90 },
    { x: 4035, y: 800, width: 90 },
  ],
  roofs: [],
  winds: [],
  dangers: [
    {
      name: 'Running out of air',
      tag: 'imagined',
      text: 'Nobody can breathe in water, but real suits hold air for hours. Ours has a tiny tank, so that diving is exciting. And no real suit can fill up on bubbles.',
      sources: [],
    },
    {
      name: 'Ice that runs after you',
      tag: 'imagined',
      text: 'Real water freezes slowly. We made this ice much faster, just to get your legs moving.',
      sources: [],
    },
    {
      name: 'Lantern jellies',
      tag: 'imagined',
      text: 'We made them up. They float up and down all day, and they sting. Swim past when they are far away, or stun them.',
      sources: [],
    },
    {
      name: 'Keyhole eels',
      tag: 'imagined',
      text: 'Also made up. When two lights in a dark hole get bright, swim away. It can only reach as far as it is long.',
      sources: [],
    },
  ],
};
