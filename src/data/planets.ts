import type { Planet, Source, StarSystem } from './types';

/**
 * Everything the game knows about its planets, in one file.
 *
 * To add a planet: copy an entry in PLANETS, change it, and add its star to
 * SYSTEMS if it is a new one. As long as you reuse an existing `terrain` and
 * hazard `kind`, no other file has to change. Run `npm test` afterwards. It
 * checks the new entry and tells you in plain words if something is off.
 */

/* ------------------------------------------------------------------ */
/* Sources: where every real number and claim comes from               */
/* ------------------------------------------------------------------ */

/** All of these were opened and checked in December 2026. */
export const SOURCES: Readonly<Record<string, Source>> = {
  // Research papers. The links go to the free copies on arxiv.org.
  agol2021: {
    name: 'Agol and others (2021), The Planetary Science Journal',
    url: 'https://arxiv.org/abs/2010.01074',
  },
  ducrot2020: {
    name: 'Ducrot and others (2020), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/2006.13826',
  },
  gillon2017: {
    name: 'Gillon and others (2017), Nature',
    url: 'https://arxiv.org/abs/1703.01424',
  },
  luger2017: {
    name: 'Luger and others (2017), Nature Astronomy',
    url: 'https://arxiv.org/abs/1703.04166',
  },
  allen2026: {
    name: 'Allen and others (2026), The Astronomical Journal',
    url: 'https://arxiv.org/abs/2512.07695',
  },
  peacock2026: {
    name: 'Peacock and others (2026), The Astronomical Journal',
    url: 'https://arxiv.org/abs/2612.29605',
  },
  bourrier2018: {
    name: 'Bourrier and others (2018), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/1807.04301',
  },
  hu2024: {
    name: 'Hu and others (2024), Nature',
    url: 'https://arxiv.org/abs/2405.04744',
  },
  patel2024: {
    name: 'Patel and others (2024), Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/2407.12898',
  },

  // NASA's list of known planets.
  archiveTrappist1: {
    name: 'NASA Exoplanet Archive: TRAPPIST-1',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1',
  },
  archive55Cancri: {
    name: 'NASA Exoplanet Archive: 55 Cancri',
    url: 'https://exoplanetarchive.ipac.caltech.edu/overview/55%20Cnc',
  },

  // Pages about our own neighborhood, used for comparisons.
  nasaSun: {
    name: 'NASA Sun Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html',
  },
  nasaMercury: {
    name: 'NASA Mercury Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html',
  },
  nasaMoon: {
    name: 'NASA Moon Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
  },
  nasaJupiter: {
    name: 'NASA Jupiter Fact Sheet',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html',
  },
  nasaTidalLocking: {
    name: 'NASA: Tidal locking',
    url: 'https://science.nasa.gov/moon/tidal-locking/',
  },
  nasaGreenhouse: {
    name: 'NASA: What is the greenhouse effect?',
    url: 'https://science.nasa.gov/climate-change/faq/what-is-the-greenhouse-effect/',
  },
  nasaEnceladus: {
    name: 'NASA: Enceladus',
    url: 'https://science.nasa.gov/saturn/moons/enceladus/',
  },
  nasaHaze: {
    name: 'NASA (2024): Webb hints at an atmosphere around a rocky exoplanet',
    url: 'https://science.nasa.gov/missions/webb/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/',
  },
  wmoRecords: {
    name: 'World Meteorological Organization: weather records',
    url: 'https://public.wmo.int/sites/default/files/2025-07/Table_Records_25Jul2025.pdf',
  },
  usgsBasalt: {
    name: "US Geological Survey (1989): teacher's guide to Hawaiian volcanoes",
    url: 'https://pubs.usgs.gov/of/1989/0685/report.pdf',
  },
  usgsObsidian: {
    name: 'US Geological Survey: obsidian',
    url: 'https://volcanoes.usgs.gov/vsc/glossary/obsidian.html',
  },
  pizzaNapoletana: {
    name: 'Associazione Verace Pizza Napoletana: the official pizza recipe',
    url: 'https://www.pizzanapoletana.org/en/ricetta_pizza_napoletana',
  },
};

/* ------------------------------------------------------------------ */
/* Star systems                                                        */
/* ------------------------------------------------------------------ */

export const SYSTEMS: readonly StarSystem[] = [
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1',
    starTemperatureK: { value: 2566, source: 'agol2021' },
    starRadiusSuns: { value: 0.1192, source: 'agol2021' },
    distanceLightYears: { value: 40.5, source: 'archiveTrappist1' },
    planetsSource: 'agol2021',
    planets: [
      { name: 'b', orbitAu: 0.01154, radiusEarths: 1.116 },
      { name: 'c', orbitAu: 0.0158, radiusEarths: 1.097 },
      { name: 'd', orbitAu: 0.02227, radiusEarths: 0.788 },
      { name: 'e', orbitAu: 0.02925, radiusEarths: 0.92 },
      { name: 'f', orbitAu: 0.03849, radiusEarths: 1.045 },
      { name: 'g', orbitAu: 0.04683, radiusEarths: 1.129 },
      { name: 'h', orbitAu: 0.06189, radiusEarths: 0.755 },
    ],
    map: { x: 400, y: 380 },
  },
  {
    id: '55-cancri',
    name: '55 Cancri',
    starTemperatureK: { value: 5172, source: 'bourrier2018' },
    starRadiusSuns: { value: 0.943, source: 'bourrier2018' },
    distanceLightYears: { value: 41, source: 'archive55Cancri' },
    planetsSource: 'bourrier2018',
    planets: [{ name: 'e', orbitAu: 0.01544, radiusEarths: 1.875 }],
    map: { x: 930, y: 270 },
  },
];

/* ------------------------------------------------------------------ */
/* Planets                                                             */
/* ------------------------------------------------------------------ */

const trappist1e: Planet = {
  id: 'trappist-1e',
  name: 'TRAPPIST-1 e',
  nickname: 'the twilight strip',
  system: 'trappist-1',
  visitOrder: 1,
  intro: 'A small rocky world under a dim red star. A gentle place to start.',

  massEarths: { value: 0.692, source: 'agol2021' },
  radiusEarths: { value: 0.92, source: 'agol2021' },
  yearDays: { value: 6.101, source: 'agol2021' },
  orbitAu: { value: 0.02925, source: 'agol2021' },
  temperature: {
    value: 249.7,
    source: 'ducrot2020',
    kind: 'equilibrium',
    note: 'If this planet has air, the real ground could be warmer. On Earth, gases in the air keep us about 33 °C warmer than we would be without them.',
  },

  terrain: 'twilight',
  hazard: { kind: 'cold', drainSeconds: 70, refillSeconds: 5 },
  layout: {
    width: 6400,
    height: 1100,
    ground: 'rolling',
    corners: [
      // The bright edge of the world, too harsh to go further.
      [0, 300], [90, 300], [90, 730], [300, 735], [560, 770], [680, 770],
      // A flat-topped hill with steps on both sides. The sunset is up here.
      [680, 665], [800, 660], [800, 550], [880, 545], [880, 440], [1240, 440],
      [1240, 550], [1400, 560], [1400, 670], [1560, 680], [1560, 790],
      // Soft dunes, with a lookout for the red star.
      [1800, 810], [2060, 785], [2240, 760], [2420, 730], [2560, 735], [2760, 795],
      // The ship, then a flat of soft dust.
      [2880, 800], [3260, 800], [3420, 808], [3700, 806],
      // A mound with the air sampler on top.
      [3980, 715], [4220, 712], [4440, 780], [4640, 800], [4700, 800],
      // A small gap to jump over. If you fall in, you can hop back out.
      [4700, 905], [4850, 905], [4850, 795], [5080, 780], [5300, 790],
      // A sunken hollow where the crystals grow.
      [5300, 910], [5920, 915], [5920, 795], [6100, 775], [6310, 770],
      // The dark edge of the world.
      [6310, 300], [6400, 300],
    ],
    ledges: [{ x: 5400, y: 795, width: 330 }],
    shipX: 3060,
    harsh: [{ from: 90, to: 640 }, { from: 6000, to: 6310 }],
    shelters: [],
    pools: [],
    stones: [
      { x: 430, width: 96, height: 210, lean: -34 },
      { x: 2150, width: 84, height: 250, lean: 26 },
      { x: 3800, width: 110, height: 230, lean: -22 },
      { x: 5010, width: 92, height: 200, lean: 30 },
      { x: 6060, width: 80, height: 180, lean: -28 },
    ],
  },
  thoughts: [
    { from: 2600, to: 2900, text: 'My tea is still warm in there.' },
    { from: 900, to: 1200, above: 460, text: 'I keep waiting for the sun to set.' },
    { from: 4480, to: 4690, text: 'It gets quieter over there.' },
    { from: 5340, to: 5900, text: 'I wish somebody else could see this.' },
    { from: 6120, to: 6300, text: 'Back there it is still evening. Here it is already night.' },
  ],
  targets: [
    {
      id: 'trappist-1e/footsteps',
      title: 'Your own footsteps',
      tag: 'measured',
      story: [
        'Gravity is the pull that keeps your boots on the ground.',
        "We can work it out from a planet's size and mass (how much stuff it is made of), and both have been measured here.",
        'On this planet you weigh about 82% of what you weigh on Earth.',
      ],
      compare: 'A 10 kg backpack would feel like about 8 kg.',
      sources: ['agol2021'],
      find: 'easy',
      clue: 'Look down. You are leaving something behind in the soft dust to the right of the ship.',
      look: 'footprints',
      x: 3500,
    },
    {
      id: 'trappist-1e/red-star',
      title: 'The red star',
      tag: 'measured',
      story: [
        'This is TRAPPIST-1, a star less than half as hot as our Sun.',
        'Cooler stars glow redder, so its light looks like embers instead of daylight.',
        'It is tiny too: only a little wider than the planet Jupiter.',
      ],
      compare: 'If the Sun were a basketball, this star would be about the size of a cherry tomato.',
      sources: ['agol2021', 'nasaSun', 'nasaJupiter'],
      find: 'easy',
      clue: 'It is hard to miss. Climb the small hill to the left of the ship and look up.',
      look: 'star',
      x: 2480,
    },
    {
      id: 'trappist-1e/air-sampler',
      title: 'The air sampler',
      tag: 'theory',
      story: [
        'This little machine sniffs for an atmosphere, the layer of gas around a planet.',
        'The James Webb Space Telescope has looked for one here too, and the honest answer so far is: we do not know yet.',
        'Spots on the star can fake the same signal, which makes it a tricky case.',
      ],
      compare: 'It is like trying to see the fuzz on a peach as it rolls past a lighthouse on the far side of the sea.',
      sources: ['allen2026'],
      find: 'easy',
      clue: 'On the hill to the right of the ship, something is sniffing the wind.',
      look: 'air-sampler',
      x: 4100,
    },
    {
      id: 'trappist-1e/endless-sunset',
      title: 'The endless sunset',
      tag: 'theory',
      story: [
        'Planets this close to their star probably end up with one side always facing it, which is called being tidally locked.',
        'If that happened here, one side never sees night, the other never sees day, and this strip in between is stuck at sunset.',
        'Scientists think it is likely, but nobody has measured it yet.',
      ],
      compare: 'Our Moon does the same to us: from Earth, we only ever see one face of it.',
      sources: ['gillon2017', 'nasaTidalLocking'],
      find: 'explore',
      clue: 'The best view is from the top of the stepped hill, far on the bright side.',
      look: 'sunset',
      x: 1000,
    },
    {
      id: 'trappist-1e/crystal-reef',
      title: 'Singing crystal reef',
      tag: 'imagined',
      story: [
        'We made this one up.',
        'Nobody has ever seen the ground on this planet, so we grew a reef of crystals that hum when you come close.',
        'If the real place has a sound, no one has heard it.',
      ],
      compare: 'It sounds like a wet finger circling the rim of a wine glass.',
      sources: [],
      find: 'explore',
      clue: 'Far on the dark side, down in a hollow, something is humming.',
      look: 'crystals',
      x: 5600,
    },
  ],
  notes: [],
  artNotes: [
    'Nobody has seen the ground here. The landscape and its singing stones are our invention.',
    'We drew the star larger than life. In the real sky it would look about 4 times as wide as our Sun does from Earth.',
  ],
  noteSources: ['nasaGreenhouse', 'agol2021', 'nasaSun'],
};

const trappist1h: Planet = {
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
    'Nobody has seen the ground here. The landscape and its singing stones are our invention.',
    'We drew the star larger than life. In the real sky it would look about twice as wide as our Sun does from Earth.',
    'Next to the star, we made the other planets about twice as wide as they would look. Nobody has seen their surfaces, so their colors are ours.',
  ],
  noteSources: ['peacock2026', 'agol2021', 'nasaSun'],
};

const cancri55e: Planet = {
  id: '55-cancri-e',
  name: '55 Cancri e',
  nickname: 'the furnace',
  system: '55-cancri',
  visitOrder: 3,
  intro: 'Bigger, heavier and hot enough to melt rock. Stay in the shade.',

  massEarths: { value: 7.99, source: 'bourrier2018' },
  radiusEarths: { value: 1.875, source: 'bourrier2018' },
  yearDays: { value: 0.7365, source: 'bourrier2018' },
  orbitAu: { value: 0.01544, source: 'bourrier2018' },
  temperature: {
    value: 1796,
    source: 'hu2024',
    kind: 'dayside',
    note: 'The reading changes a lot from visit to visit. Webb saw about 600 °C on one and about 2,000 °C on another, and nobody is sure why.',
  },

  terrain: 'lava',
  hazard: { kind: 'heat', drainSeconds: 9, refillSeconds: 2.5 },
  layout: {
    width: 6400,
    height: 1000,
    ground: 'angular',
    corners: [
      [0, 250], [90, 250], [90, 700], [860, 700], [1000, 706], [1160, 700], [1460, 700],
      // A ramp and three low steps up to a plateau.
      [1780, 610], [1780, 574], [1900, 574], [1900, 538], [2280, 538],
      // Back down, over the first small crack.
      [2600, 690], [2690, 690], [2690, 735], [2745, 735], [2745, 690],
      // The shore of the lava sea, then stepping stones across it.
      [3130, 690], [3130, 735], [3185, 735], [3185, 690], [3290, 690],
      [3290, 735], [3345, 735], [3345, 688], [3450, 688],
      [3450, 735], [3505, 735], [3505, 690], [3610, 690],
      [3610, 735], [3665, 735], [3665, 690],
      // A hill of ramps. The way up to the haze starts at the top.
      [3950, 690], [4310, 530], [4470, 530], [4830, 690],
      // Two more cracks.
      [4900, 690], [4900, 735], [4955, 735], [4955, 690], [5060, 690],
      [5060, 735], [5115, 735], [5115, 690], [5400, 690],
      // Up to the black glass.
      [5600, 620], [5600, 584], [5700, 584], [5700, 548], [6120, 548], [6310, 560],
      [6310, 200], [6400, 200],
    ],
    ledges: [
      // A long ramp back over your head, and the lookout it leads to.
      { x: 3930, y: 330, width: 350, rise: -160 },
      { x: 3740, y: 330, width: 190 },
    ],
    shipX: 480,
    harsh: [{ from: 90, to: 6310 }],
    shelters: [
      { from: 1180, to: 1420 },
      { from: 2030, to: 2260 },
      { from: 2930, to: 3110 },
      { from: 3700, to: 3880 },
      { from: 4330, to: 4460 },
      { from: 5170, to: 5350 },
      { from: 5760, to: 5870 },
    ],
    pools: [
      { from: 2690, to: 2745, y: 712 },
      { from: 3130, to: 3185, y: 712 },
      { from: 3290, to: 3345, y: 712 },
      { from: 3450, to: 3505, y: 712 },
      { from: 3610, to: 3665, y: 712 },
      { from: 4900, to: 4955, y: 712 },
      { from: 5060, to: 5115, y: 712 },
    ],
    stones: [
      { x: 250, width: 120, height: 270, lean: 30 },
      { x: 1640, width: 80, height: 150, lean: -22 },
      { x: 2830, width: 74, height: 180, lean: 20 },
      { x: 4640, width: 84, height: 190, lean: 26 },
      { x: 5480, width: 78, height: 170, lean: -24 },
    ],
  },
  thoughts: [
    { from: 620, to: 860, text: 'Everything is heavier here. Even this thought.' },
    { from: 2040, to: 2250, text: 'Five more minutes in the shade.' },
    { from: 2760, to: 2920, text: 'It is beautiful. It would also eat my boots.' },
    { from: 3740, to: 3930, above: 345, text: 'Worth every heavy step.' },
    { from: 6120, to: 6290, text: 'I can see my face in the glass. I look happy.' },
  ],
  targets: [
    {
      id: '55-cancri-e/heavy-boots',
      title: 'Heavy boots',
      tag: 'measured',
      story: [
        'This planet packs about 8 times as much stuff as Earth into a ball not quite twice as wide.',
        'That makes gravity about 2.3 times as strong as at home.',
        'No wonder your jumps feel more like hiccups.',
      ],
      compare: 'A 10 kg backpack would feel like about 23 kg, as heavy as a full travel suitcase.',
      sources: ['bourrier2018'],
      find: 'easy',
      clue: 'Your feet already know this one. Look at the cracked ground near the ship.',
      look: 'boot-cracks',
      x: 960,
    },
    {
      id: '55-cancri-e/short-year',
      title: 'The 18-hour year',
      tag: 'measured',
      story: [
        'A year is one full trip around a star.',
        'This planet hugs its star so tightly that the whole trip takes less than 18 hours.',
        'Seen from here, the star would look about 60 times as wide as our Sun does from Earth.',
      ],
      compare: 'Celebrate your birthday at lunch, and the next one comes before breakfast.',
      sources: ['bourrier2018', 'nasaSun'],
      find: 'easy',
      clue: 'Rest in the first patch of shade and look at the star.',
      look: 'orbit-clock',
      x: 1300,
    },
    {
      id: '55-cancri-e/lava-sea',
      title: 'The lava sea',
      tag: 'theory',
      story: [
        'The side facing the star was measured at roughly 1,500 °C, and many rocks melt well below that.',
        'So a sea of melted rock is a very good guess.',
        'No telescope has ever seen it directly, and the readings change from one look to the next.',
      ],
      compare: 'A wood-fired pizza oven reaches about 450 °C. This is around 1,000 degrees hotter.',
      sources: ['hu2024', 'patel2024', 'usgsBasalt', 'pizzaNapoletana'],
      find: 'easy',
      clue: 'Stand in the shade at the shore, where the glow is brightest.',
      look: 'lava-sea',
      x: 3030,
    },
    {
      id: '55-cancri-e/strange-haze',
      title: 'The strange haze',
      tag: 'theory',
      story: [
        'When the Webb telescope measured the heat of this planet, it was cooler than bare rock should be.',
        'One explanation is an atmosphere, a layer of gas that carries heat away, perhaps bubbling up out of the lava.',
        'That is a good hint, but it is not proof.',
      ],
      compare: 'It is like finding your soup cooler than it should be, and guessing that someone blew on it.',
      sources: ['hu2024', 'nasaHaze'],
      find: 'explore',
      clue: 'From the top of the big hill, a long ramp leads back over your head to a lookout.',
      look: 'haze',
      x: 3830,
      y: 330,
    },
    {
      id: '55-cancri-e/glass-spires',
      title: 'Black glass spires',
      tag: 'imagined',
      story: [
        'We invented these.',
        'On Earth, lava that cools very fast can turn into a natural black glass called obsidian, so we grew a whole forest of it.',
        'Nobody knows what really stands here, if anything does.',
      ],
      compare: 'Think of a broken bottle, if the bottle were as tall as a church.',
      sources: ['usgsObsidian'],
      find: 'explore',
      clue: 'Something dark and shiny stands at the far end, past the last cracks.',
      look: 'glass-spires',
      x: 5960,
    },
  ],
  notes: [
    'Studies do not fully agree on how heavy this planet is. Some find up to about 9.4 Earth masses, which would make gravity about 2.7 times as strong as at home.',
  ],
  artNotes: [
    'Nobody has seen the ground here. The landscape and its singing stones are our invention.',
    'We turned the light down a lot. Real starlight here would be more than 2,000 times as strong as sunlight on Earth.',
    'Astronomers know of five planets around this star. You can only visit this one.',
  ],
  noteSources: ['patel2024', 'archive55Cancri', 'bourrier2018', 'nasaSun'],
};

/** In the order they are shown. */
export const PLANETS: readonly Planet[] = [trappist1e, trappist1h, cancri55e];

export function planetById(id: string): Planet {
  const planet = PLANETS.find((candidate) => candidate.id === id);
  if (!planet) throw new Error(`There is no planet called "${id}".`);
  return planet;
}

export function systemOf(planet: Planet): StarSystem {
  const system = SYSTEMS.find((candidate) => candidate.id === planet.system);
  if (!system) throw new Error(`There is no star system called "${planet.system}".`);
  return system;
}
