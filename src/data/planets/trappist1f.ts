import type { Planet } from '../types';

/** TRAPPIST-1 f: ice above, and maybe a dark ocean below. Take a deep breath. */
export const trappist1f: Planet = {
  id: 'trappist-1f',
  name: 'TRAPPIST-1 f',
  nickname: 'the hidden ocean',
  system: 'trappist-1',
  visitOrder: 4,
  intro: 'About as large and as heavy as Earth. Under its ice, there may be a very deep ocean.',

  massEarths: { value: 1.039, source: 'agol2021' },
  radiusEarths: { value: 1.045, source: 'agol2021' },
  yearDays: { value: 9.20754, source: 'agol2021' },
  orbitAu: { value: 0.03849, source: 'agol2021' },
  temperature: {
    value: 217.7,
    source: 'ducrot2020',
    kind: 'equilibrium',
    note: 'Air could keep it warmer. In one computer model with enough carbon dioxide, some water even stays open on the side that faces the star.',
  },

  terrain: 'deep',
  hazard: { kind: 'air', drainSeconds: 22, refillSeconds: 2.2 },
  layout: {
    width: 6600,
    height: 2040,
    ground: 'rolling',
    corners: [
      // The ice on the left side, with a low hill and the ship.
      [0, 380], [70, 380], [70, 800], [360, 800], [560, 730], [760, 730], [940, 800], [1400, 800],
      // The first hole, and a shallow cave under the ice.
      [1400, 1200], [1780, 1200], [2000, 1330], [2480, 1330],
      // The deep. The lighthouse stands at the bottom of it.
      [2480, 1600], [2900, 1600], [3200, 1760], [3620, 1760], [3900, 1700], [4200, 1700],
      // The glow garden, and the way up to the last hole.
      [4200, 1420], [4900, 1420], [5060, 1330], [5300, 1330],
      // The ice on the right side.
      [5300, 800], [6530, 800], [6530, 380], [6600, 380],
    ],
    ledges: [
      // The ice tower.
      { x: 5760, y: 712, width: 120 },
      { x: 5900, y: 624, width: 120 },
      { x: 5760, y: 536, width: 120 },
      { x: 5900, y: 448, width: 270 },
      // Shelves in the deep.
      { x: 2480, y: 1420, width: 90 },
      { x: 4100, y: 1560, width: 100 },
    ],
    shipX: 1120,
    harsh: [],
    shelters: [],
    pools: [],
    sea: {
      y: 830,
      bubbles: [
        { x: 1880, width: 100, top: 990 },
        { x: 2960, width: 100, top: 1030 },
        { x: 4030, width: 110, top: 830 },
        { x: 4620, width: 100, top: 1210 },
      ],
    },
    blocks: [
      // The ice on top of the ocean.
      { x: 1760, y: 800, width: 660, height: 190 },
      { x: 2700, y: 800, width: 1260, height: 230 },
      { x: 4200, y: 800, width: 820, height: 200 },
      // Rocks under water.
      { x: 1990, y: 1120, width: 390, height: 90 },
      { x: 3050, y: 1250, width: 170, height: 130 },
      { x: 3560, y: 1330, width: 240, height: 110 },
      { x: 4330, y: 1130, width: 570, height: 80 },
    ],
    stones: [
      { x: 440, width: 90, height: 200, lean: -16 },
      { x: 1880, width: 74, height: 150, lean: 10 },
      { x: 2960, width: 90, height: 210, lean: -14 },
      { x: 4620, width: 80, height: 160, lean: 12 },
      { x: 5440, width: 96, height: 230, lean: 18 },
    ],
  },
  thoughts: [
    { from: 1205, to: 1385, text: 'All these candles. Did anybody sing for her?' },
    { from: 1500, to: 1750, below: 900, text: 'It is so quiet. I can hear my own bubbles.' },
    { from: 2000, to: 2400, above: 810, text: 'An ocean with a lid, like soup.' },
    { from: 3250, to: 3600, below: 1500, text: 'Down here, up is just an idea.' },
    { from: 4350, to: 4880, below: 1240, text: 'I should have brought a watering can. Or not.' },
    { from: 5900, to: 6170, above: 460, text: 'All that ice. And I have no skates.' },
  ],
  targets: [
    {
      id: 'trappist-1f/birthdays',
      title: 'Forty birthdays',
      tag: 'measured',
      story: [
        'A year is one trip around the star, and this planet needs only about 9 days for it.',
        'While you have one birthday on Earth, you would have about 40 of them here.',
      ],
      compare: 'That is a lot of cake. At least the whole planet is a fridge.',
      sources: ['agol2021'],
      find: 'easy',
      clue: 'Somebody left a cake with many candles, just to the right of the ship.',
      look: 'birthday-cake',
      x: 1318,
    },
    {
      id: 'trappist-1f/ice-lid',
      title: 'A lid of ice',
      tag: 'theory',
      story: [
        'If this planet has a lot of water, most of it hides under ice.',
        'In a computer model, the ice is about 5 to 7 km thick, and the ocean below it more than 100 km deep.',
      ],
      compare: 'The deepest spot in the oceans of Earth is only about 11 km deep.',
      sources: ['kleisioti2026', 'noaaDepth'],
      find: 'easy',
      clue: 'Somebody tried to measure the ice. Go right, across the holes, until you see a long red pole.',
      look: 'ice-pole',
      x: 2860,
      y: 800,
    },
    {
      id: 'trappist-1f/water-share',
      title: 'Too light for a rock',
      tag: 'theory',
      story: [
        'For its size, this planet is a bit too light to be made like Earth.',
        'Water is light, so one explanation is a lot of it: about 5% of the whole weight, instead of the 0.02% that Earth has.',
        'It could also have less iron inside, and nobody knows yet which one is true.',
      ],
      compare: 'If all the water of Earth were one glass, this planet would have about 200 glasses.',
      sources: ['agol2021', 'usgsWater'],
      find: 'easy',
      clue: 'Two glass balls stand on the ice at the right side, a tiny one and a big one.',
      look: 'water-balls',
      x: 5590,
    },
    {
      id: 'trappist-1f/warm-inside',
      title: 'Warm from inside',
      tag: 'theory',
      story: [
        'So far from the light, what could keep an ocean from freezing?',
        'Rocks deep inside give off a little heat for billions of years, and the pull of the star and the other planets kneads the whole planet like dough.',
        'In a computer model, both together keep the water liquid.',
      ],
      compare: 'Bend a paper clip back and forth a few times, and touch the bend. It gets warm, too.',
      sources: ['kleisioti2026'],
      find: 'explore',
      clue: 'Follow the bubbles down to the bottom of the deep. Something is warm there, to the right of the lighthouse.',
      look: 'warm-vents',
      x: 3930,
    },
    {
      id: 'trappist-1f/glow-garden',
      title: 'The glow garden',
      tag: 'imagined',
      story: [
        'We made this one up.',
        'No starlight ever comes down here, so what would a garden do?',
        'We think it would bring its own lamps.',
      ],
      compare: 'Think of glowing stars on the ceiling of a bedroom, only that these ones grow.',
      sources: [],
      find: 'explore',
      clue: 'There is a cave under the ice on the right side, and it is not dark at all.',
      look: 'glow-garden',
      x: 4470,
    },
  ],
  notes: [
    'Nobody knows yet if there is any water or air here. The Webb telescope watched the planet cross its star five times, and that only ruled out one kind of air: a thick cover of hydrogen.',
  ],
  artNotes: [
    'Nobody has seen the ground here. The landscape, its singing stones and all of its animals are our invention.',
    'We made the ice and the ocean a lot thinner, so that you can swim to the bottom in a few seconds.',
    'We drew the star larger than life. In the real sky it would look about three times as wide as our Sun does from Earth.',
  ],
  noteSources: ['fauchez2019', 'lim2026', 'agol2021', 'nasaSun'],
};
