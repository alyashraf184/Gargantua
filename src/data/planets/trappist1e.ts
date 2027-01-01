import type { Planet } from '../types';

/** TRAPPIST-1 e: a permanent sunset, and a gentle place to start. */
export const trappist1e: Planet = {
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
    lightPaths: [
      // It lifts you from the edge of the stepped hill to the highest dream stone.
      { shape: 'orbit', name: 'This planet\'s orbit', sources: ['agol2021'], x: 1330, y: 300, width: 300, height: 300 },
      // From the stepped hill over the dunes, to the lookout for the red star.
      {
        shape: 'flare', name: 'The light of a flare', sources: ['vida2017', 'davenport2014'],
        x: 1376, y: 556, width: 1130, height: 214,
      },
      // High above the crystals, from one dream stone to the next.
      {
        shape: 'transit', name: 'The light of the star when e passes it', sources: ['agol2021'],
        x: 5340, y: 563, width: 560, height: 120, needsDream: true,
      },
    ],
  },
  grandSky: {
    // The stepped hill, the mound with the air sampler, and the bridge over the crystals.
    vistas: [{ from: 860, to: 1330 }, { from: 3930, to: 4330 }, { from: 5330, to: 5760 }],
    first: 20,
    every: 42,
    crossing: ['d', 'c', 'b'],
  },
  thoughts: [
    { from: 2600, to: 2900, text: 'My tea is still warm in there.' },
    { from: 900, to: 1200, above: 460, text: 'I keep waiting for the sun to set.' },
    { from: 4480, to: 4690, text: 'It gets quieter over there.' },
    { from: 5340, to: 5900, text: 'I wish somebody else could see this.' },
    { from: 6120, to: 6300, text: 'The farther I walk, the longer my shadow gets.' },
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
    'Nobody has seen the ground here. The landscape, its singing stones and all of its animals are our invention.',
    'We drew the star larger than life. In the real sky it would look about 4 times as wide as our Sun does from Earth.',
    'The golden paths of Reality View are curves that were really measured: the orbit of this planet, a flare, and the light of the star while the planet passes it. We drew them very large. In real life, that dip takes away only about half a percent of the light. And of course, nobody can ride on them.',
    'Other planets really move across this star. But that takes about half an hour, and they only take away a small part of the light. The dark sky, the glowing ring and the stars that fall are our invention.',
  ],
  noteSources: ['nasaGreenhouse', 'agol2021', 'nasaSun', 'vida2017', 'davenport2014'],
};
