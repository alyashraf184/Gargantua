import type { Planet } from '../types';

/** TRAPPIST-1 g: a storm that never ends, and that carries whoever dares to jump. */
export const trappist1g: Planet = {
  id: 'trappist-1g',
  name: 'TRAPPIST-1 g',
  nickname: 'the endless storm',
  system: 'trappist-1',
  visitOrder: 3,
  intro: 'The largest of the seven planets around this star. If it has air, the wind never rests.',

  massEarths: { value: 1.321, source: 'agol2021' },
  radiusEarths: { value: 1.129, source: 'agol2021' },
  yearDays: { value: 12.352446, source: 'agol2021' },
  orbitAu: { value: 0.04683, source: 'agol2021' },
  temperature: {
    value: 197.3,
    source: 'ducrot2020',
    kind: 'equilibrium',
    note: 'Air would change this a lot. In one computer model with very thick air, the average is about −7 °C.',
  },

  terrain: 'storm',
  hazard: { kind: 'cold', drainSeconds: 45, refillSeconds: 6 },
  layout: {
    width: 7400,
    height: 1480,
    ground: 'rolling',
    corners: [
      // A high wall, then the hill where the windmill stands.
      [0, 430], [70, 430], [70, 1000], [330, 1000], [520, 930], [900, 930], [1080, 990], [1250, 990],
      // The first wide canyon, with rising air in the middle.
      [1250, 1260], [1650, 1260], [1650, 990],
      // Open land with a low hill. This is where the tumblers live.
      [1900, 1000], [2420, 1000], [2580, 965], [2760, 965], [2920, 1000], [3780, 1000], [3900, 990],
      // The second wide canyon. Only a storm can carry you over it.
      [3900, 1260], [4310, 1260], [4310, 990],
      // The cave, and the ship.
      [4560, 1000], [5600, 1000], [5800, 940], [6020, 940], [6200, 1005], [6380, 1005],
      // A dip, and the high terrace of the kite tree.
      [6380, 1085], [6620, 1085], [6620, 1005], [6900, 1005], [6900, 745], [7330, 745],
      [7330, 430], [7400, 430],
    ],
    ledges: [
      // Ways out of the first canyon.
      { x: 1250, y: 1170, width: 80 },
      { x: 1250, y: 1080, width: 80 },
      { x: 1570, y: 1170, width: 80 },
      { x: 1570, y: 1080, width: 80 },
      // The wind tower.
      { x: 3080, y: 912, width: 120 },
      { x: 3220, y: 824, width: 120 },
      { x: 3080, y: 736, width: 120 },
      { x: 3220, y: 648, width: 120 },
      { x: 3080, y: 560, width: 120 },
      { x: 3220, y: 472, width: 270 },
      // Ways out of the second canyon.
      { x: 3900, y: 1170, width: 80 },
      { x: 3900, y: 1080, width: 80 },
      { x: 4230, y: 1170, width: 80 },
      { x: 4230, y: 1080, width: 80 },
      // Up to the terrace.
      { x: 6780, y: 920, width: 95 },
      { x: 6680, y: 832, width: 140 },
    ],
    shipX: 5240,
    harsh: [{ from: 1250, to: 1650 }, { from: 1900, to: 2920 }, { from: 3900, to: 4310 }],
    shelters: [],
    pools: [],
    stones: [
      { x: 1160, width: 90, height: 190, lean: 26 },
      { x: 1780, width: 100, height: 230, lean: 38 },
      { x: 3780, width: 96, height: 210, lean: 34 },
      { x: 4430, width: 84, height: 170, lean: 22 },
      { x: 6290, width: 110, height: 250, lean: 40 },
    ],
  },
  thoughts: [
    { from: 420, to: 640, text: 'The wind has a lot to say up here.' },
    { from: 1920, to: 2120, text: 'My laundry would land on the next planet.' },
    { from: 3240, to: 3480, above: 480, text: 'Hold on to your helmet.' },
    { from: 5390, to: 5612, text: 'Who brings a scale to a planet like this? Lima does.' },
    { from: 5620, to: 5760, text: 'The snow looks like it is late for something.' },
    { from: 7180, to: 7320, text: 'It is singing. Or that is only my helmet.' },
  ],
  targets: [
    {
      id: 'trappist-1g/almost-home',
      title: 'Almost home',
      tag: 'measured',
      story: [
        'This planet is about 13% wider than Earth, and about 32% heavier.',
        'Put both together, and the pull under your boots is almost the same as at home: only about 4% stronger.',
      ],
      compare: 'If a scale shows 60 kg at home, it would show about 62 kg here.',
      sources: ['agol2021'],
      find: 'easy',
      clue: 'Somebody left a scale in the snow, just to the right of the ship.',
      look: 'scale',
      x: 5550,
    },
    {
      id: 'trappist-1g/wind-gauge',
      title: 'The wind gauge',
      tag: 'theory',
      story: [
        'Nobody knows yet if this planet has any air, so nobody has ever measured wind here.',
        'But the same side of it probably always faces the star, and computer models of planets like that grow strong winds that never stop.',
        'This little wheel is waiting to find out.',
      ],
      compare: 'Open a fridge on a hot day, and you feel cold air moving. Here, the fridge would be half the planet.',
      sources: ['turbet2018', 'sergeev2022'],
      find: 'easy',
      clue: 'It spins on top of the low hill in the open land, to the left of the tower.',
      look: 'wind-gauge',
      x: 2670,
    },
    {
      id: 'trappist-1g/frozen-air',
      title: 'Frozen air',
      tag: 'theory',
      story: [
        'Carbon dioxide is the gas that makes soda fizzy.',
        'If the air here is made of it, the night side could get so cold that the gas freezes and falls as frost.',
        'In computer models it even piles up into glaciers (slow rivers of ice) that creep back toward the day side.',
      ],
      compare: 'You may have seen frozen carbon dioxide on a stage. It is called dry ice, and it makes the fog.',
      sources: ['turbet2018'],
      find: 'easy',
      clue: 'White fog lies at the bottom of the canyon, to the left of the ship.',
      look: 'air-frost',
      x: 4105,
    },
    {
      id: 'trappist-1g/star-bite',
      title: 'A bite out of the star',
      tag: 'measured',
      story: [
        'About every 36 days, planet f overtakes this one on the inner track.',
        'For a while it stands right between you and the star, and covers about a fifth of it.',
        'Nobody has watched it from here, but the measured sizes and orbits tell us so.',
      ],
      compare: 'If the star were a cookie, that would be one good bite.',
      sources: ['agol2021'],
      find: 'explore',
      clue: 'Climb to the very top of the wind tower, and look at the star.',
      look: 'star-bite',
      x: 3400,
      y: 472,
    },
    {
      id: 'trappist-1g/kite-tree',
      title: 'The kite tree',
      tag: 'imagined',
      story: [
        'We made this one up.',
        'What would a plant do in a storm that never ends?',
        'We think it would let its leaves fly like kites, and hold on tight with its roots.',
      ],
      compare: 'Think of a balloon seller at the fair who is a little afraid of letting go.',
      sources: [],
      find: 'explore',
      clue: 'Something colorful is flying above the high terrace, at the far right end.',
      look: 'kite-tree',
      x: 7120,
    },
  ],
  notes: [
    'Nobody knows yet if there is any air here. The Hubble telescope has only ruled out one kind: a clear sky full of hydrogen, the lightest of all gases.',
  ],
  artNotes: [
    'Nobody has seen the ground here. The landscape, its singing stones and all of its animals are our invention.',
    'We drew the star larger than life. In the real sky it would look about two and a half times as wide as our Sun does from Earth.',
    'Planet f moves much more slowly in real life. We sped it up, and it comes by far more often.',
  ],
  noteSources: ['fauchez2019', 'wakeford2019', 'agol2021', 'nasaSun'],
};
