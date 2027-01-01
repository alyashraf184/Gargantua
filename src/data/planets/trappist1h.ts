import type { Planet } from '../types';

/** TRAPPIST-1 h: dark, cold, and so light that you fly when you jump. */
export const trappist1h: Planet = {
  id: 'trappist-1h',
  name: 'TRAPPIST-1 h',
  nickname: 'the quiet ice',
  system: 'trappist-1',
  visitOrder: 2,
  intro: 'The outermost planet of its star. Dark, cold, and very light on your feet.',

  massEarths: { value: 0.326, source: 'agol2021' },
  radiusEarths: { value: 0.755, source: 'agol2021' },
  yearDays: { value: 18.773, source: 'agol2021' },
  orbitAu: { value: 0.06189, source: 'agol2021' },
  temperature: {
    value: 171.7,
    source: 'ducrot2020',
    kind: 'equilibrium',
    note: 'The Webb telescope has not found any air here so far. If there is some after all, the real ground could be warmer.',
  },

  terrain: 'ice',
  hazard: { kind: 'cold', drainSeconds: 45, refillSeconds: 6 },
  layout: {
    width: 7040,
    height: 1500,
    ground: 'rolling',
    corners: [
      [0, 400], [90, 400], [90, 930], [320, 945], [420, 950],
      // The ship, then a rise to look at the sky from.
      [900, 950], [1040, 925], [1240, 925], [1400, 950], [1560, 950],
      // The first wide gap, made for a very long jump.
      [1560, 1240], [1890, 1240], [1890, 950], [2160, 950],
      // The frozen lake.
      [2380, 985], [3180, 985], [3320, 955], [3430, 955],
      // The second wide gap.
      [3430, 1230], [3790, 1230], [3790, 950],
      // Flat ground under the ice tower, then a row of pits.
      [4900, 950], [4900, 1130], [5230, 1130], [5230, 950], [5400, 950],
      [5400, 1130], [5640, 1130], [5640, 950], [5800, 950],
      // The deep canyon with the geyser.
      [5800, 1330], [6120, 1330], [6120, 930], [6300, 905], [6560, 900], [6950, 900],
      [6950, 400], [7040, 400],
    ],
    ledges: [
      // Ways out of the two wide gaps.
      { x: 1560, y: 1095, width: 80 },
      { x: 1810, y: 1095, width: 80 },
      { x: 3430, y: 1090, width: 80 },
      { x: 3710, y: 1090, width: 80 },
      // The ice tower, climbed in four floaty jumps.
      { x: 4090, y: 780, width: 160 },
      { x: 4330, y: 605, width: 150 },
      { x: 4110, y: 425, width: 150 },
      { x: 4350, y: 250, width: 300 },
      // Ways out of the deep canyon.
      { x: 6020, y: 1175, width: 100 },
      { x: 5800, y: 1010, width: 90 },
    ],
    shipX: 640,
    harsh: [{ from: 2380, to: 3180 }, { from: 4900, to: 6120 }],
    shelters: [],
    pools: [],
    stones: [
      { x: 300, width: 110, height: 250, lean: 24 },
      { x: 2260, width: 90, height: 190, lean: -28 },
      { x: 3300, width: 100, height: 240, lean: 30 },
      { x: 5320, width: 84, height: 170, lean: -20 },
      { x: 6260, width: 120, height: 270, lean: 34 },
    ],
  },
  thoughts: [
    { from: 120, to: 460, text: 'So quiet. I can hear my own heart.' },
    { from: 770, to: 930, text: 'Footprints. Not mine. Nothing here blows them away.' },
    { from: 1420, to: 1550, text: 'That is far. But I am light today.' },
    { from: 2620, to: 2950, text: 'Please hold. Please hold.' },
    { from: 4350, to: 4650, above: 260, text: 'From up here, my ship looks like a toy.' },
    { from: 6560, to: 6940, text: 'If anyone asks: I went all the way to the end.' },
  ],
  targets: [
    {
      id: 'trappist-1h/neighbors',
      title: 'Neighbors in the sky',
      tag: 'measured',
      story: [
        'Seven planets circle this star, and their orbits (the paths they follow around it) are packed tightly together.',
        'All seven would fit inside the path that Mercury takes around our Sun.',
        'So from here, the neighbors would look like little moons instead of dots.',
      ],
      compare: 'At its closest, the planet next door would look about 70% as wide as our Moon does from Earth.',
      sources: ['agol2021', 'nasaMercury', 'nasaMoon'],
      find: 'easy',
      clue: 'Just past the ship the ground rises a little. Stop there and look up.',
      look: 'neighbors',
      x: 1140,
    },
    {
      id: 'trappist-1h/long-jump',
      title: 'A very long jump',
      tag: 'measured',
      story: [
        "Gravity here is about 57% of Earth's, worked out from the planet's measured size and mass (how much stuff it is made of).",
        'The same push from your legs carries you higher and keeps you up longer.',
        'The glowing curve is a full-speed jump, drawn with that real number.',
      ],
      compare: 'If you can jump 40 cm at home, the same jump here would take you up about 70 cm.',
      sources: ['agol2021'],
      find: 'easy',
      clue: 'Take a running jump over the first wide gap.',
      look: 'jump-arc',
      x: 1975,
    },
    {
      id: 'trappist-1h/frozen-ground',
      title: 'The frozen ground',
      tag: 'theory',
      story: [
        'Judging by its starlight alone, this planet should be around −100 °C.',
        'That is easily cold enough for water ice.',
        'Still, no telescope has found ice here, so this lake is a good guess and not a fact.',
      ],
      compare: 'The coldest air ever measured on Earth, in Antarctica, was about −89 °C.',
      sources: ['ducrot2020', 'peacock2026', 'wmoRecords'],
      find: 'easy',
      clue: 'The wide, flat lake after the first gap is worth a closer look.',
      look: 'frozen-ground',
      x: 2780,
    },
    {
      id: 'trappist-1h/orbital-rhythm',
      title: 'The orbital rhythm',
      tag: 'measured',
      story: [
        'One trip around the star takes 18.8 Earth days here, and 12.4 on planet g, the next one in.',
        'So h goes around about 2 times while g goes around 3.',
        'Astronomers call a matching beat like this a resonance.',
      ],
      compare: 'Tap 2 beats with one hand while the other taps 3. That is the song these planets keep.',
      sources: ['agol2021', 'luger2017'],
      find: 'explore',
      clue: 'Something is ticking at the very top of the ice tower.',
      look: 'orbit-rhythm',
      x: 4520,
      y: 250,
    },
    {
      id: 'trappist-1h/ice-geyser',
      title: 'Ice geyser',
      tag: 'imagined',
      story: [
        'This one is pure imagination.',
        'A geyser is a natural fountain that throws water or steam into the air, and nobody has seen one here.',
        'We borrowed the idea from Enceladus, a moon of Saturn that really does spray icy water into space.',
      ],
      compare: 'Picture a shaken bottle of soda the size of a house.',
      sources: ['nasaEnceladus'],
      find: 'explore',
      clue: 'Down in the deepest canyon, far to the right, something keeps sneezing.',
      look: 'geyser',
      x: 5930,
    },
  ],
  notes: [],
  artNotes: [
    'Nobody has seen the ground here. The landscape, its singing stones and all of its animals are our invention.',
    'We drew the star larger than life. In the real sky it would look about twice as wide as our Sun does from Earth.',
    'Next to the star, we made the other planets about twice as wide as they would look. Nobody has seen their surfaces, so their colors are ours.',
  ],
  noteSources: ['peacock2026', 'agol2021', 'nasaSun'],
};
