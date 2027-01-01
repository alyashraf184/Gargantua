import type { Planet } from '../types';

/** LP 791-18 d: as big as Earth, squeezed by its neighbor, and maybe full of volcanoes. */
export const lp79118d: Planet = {
  id: 'lp-791-18-d',
  name: 'LP 791-18 d',
  nickname: 'the restless one',
  system: 'lp-791-18',
  visitOrder: 8,
  intro: 'As big as Earth, but it cannot sit still. There may be volcanoes everywhere.',

  massEarths: { value: 0.91, source: 'greklekMcKeon2025' },
  radiusEarths: { value: 1.032, source: 'greklekMcKeon2025' },
  yearDays: { value: 2.75485, source: 'greklekMcKeon2025' },
  orbitAu: { value: 0.01992, source: 'greklekMcKeon2025' },
  temperature: {
    value: 395.5,
    source: 'archiveLp79118',
    kind: 'equilibrium',
    note: 'Air, or heat from the inside of the planet, could make it even hotter.',
  },

  terrain: 'ash',
  hazard: { kind: 'heat', drainSeconds: 40, refillSeconds: 4 },
  layout: {
    width: 8200,
    height: 1130,
    ground: 'rolling',
    corners: [
      // The balconies of the stone organ, and the hill with the ship.
      [0, 300], [70, 300], [70, 780], [440, 780], [600, 740], [980, 740], [1120, 780], [2080, 780],
      // A block of dark stone, and behind it three creeks of lava.
      [2080, 600], [2760, 600], [2760, 780], [2940, 780],
      [2940, 830], [3040, 830], [3040, 780], [3180, 780],
      [3180, 830], [3290, 830], [3290, 780], [3430, 780],
      [3430, 830], [3540, 830], [3540, 780], [3720, 780],
      // The hill with the telescope, and the flat land where somebody big lives.
      [3900, 700], [4180, 700], [4340, 780], [5900, 780],
      // One more creek, and then the long climb.
      [5900, 830], [6010, 830], [6010, 780], [6120, 780], [6260, 720], [6560, 720],
      [6560, 420], [7000, 420], [7000, 600], [7130, 600], [7130, 420], [7500, 420],
      [7640, 480], [8130, 480], [8130, 200], [8200, 200],
    ],
    ledges: [
      // Up to the stone organ.
      { x: 330, y: 690, width: 110 },
      { x: 200, y: 600, width: 110 },
      { x: 330, y: 510, width: 110 },
      { x: 90, y: 420, width: 210 },
      // The shelf above the first chimney, the step up to the block of stone, and the slow way from there.
      { x: 1790, y: 400, width: 160 },
      { x: 1960, y: 690, width: 100 },
      { x: 1980, y: 500, width: 80 },
      // The way back up to the block, for everybody who comes from the right.
      { x: 2760, y: 690, width: 64 },
      // The slow way up the last cliff.
      { x: 6320, y: 625, width: 110 },
      { x: 6190, y: 530, width: 110 },
      { x: 6320, y: 435, width: 110 },
      // Out of the gap.
      { x: 7084, y: 510, width: 46 },
    ],
    shipX: 800,
    harsh: [{ from: 70, to: 8130 }],
    shelters: [
      { from: 1240, to: 1400 },
      { from: 2540, to: 2690 },
      { from: 3570, to: 3700 },
      { from: 4400, to: 4560 },
      { from: 5770, to: 5890 },
      { from: 7180, to: 7310 },
      { from: 7760, to: 7990 },
    ],
    pools: [
      { from: 2940, to: 3040, y: 806 },
      { from: 3180, to: 3290, y: 806 },
      { from: 3430, to: 3540, y: 806 },
      { from: 5900, to: 6010, y: 806 },
    ],
    stones: [
      { x: 600, width: 84, height: 190, lean: -18 },
      { x: 1480, width: 90, height: 220, lean: 24 },
      { x: 2850, width: 80, height: 180, lean: -14 },
      { x: 4620, width: 76, height: 170, lean: 16 },
      { x: 7560, width: 90, height: 210, lean: -22 },
    ],
  },
  thoughts: [
    { from: 930, to: 1080, text: 'The ground hums. Or is that my stomach?' },
    { from: 2100, to: 2280, above: 610, text: 'It smells like old eggs. I should not smell anything.' },
    { from: 2310, to: 2500, above: 610, text: 'A toy volcano, next to a real one. That is so Lima.' },
    { from: 3050, to: 3170, text: 'Warm feet at last. Maybe a bit too warm.' },
    { from: 5560, to: 5700, text: 'So flat. Somebody must have trampled it.' },
    { from: 6640, to: 6900, above: 430, text: 'From up here, the volcano looks almost cozy.' },
  ],
  targets: [
    {
      id: 'lp-791-18-d/stretched',
      title: 'Kneaded like dough',
      tag: 'theory',
      story: [
        'A big neighbor pulls at this planet again and again, so its way around the star is never a perfect circle.',
        'The star squeezes it a bit more when it is closer, and a bit less when it is farther away.',
        'All that kneading probably keeps it very hot inside.',
      ],
      compare: 'Bend a paper clip back and forth, quickly and many times. Then touch the bend. It is warm!',
      sources: ['nasaLp79118', 'greklekMcKeon2025'],
      find: 'easy',
      clue: 'To the right of the ship, two clamps pull at something soft.',
      look: 'stone-dough',
      x: 1130,
    },
    {
      id: 'lp-791-18-d/volcanoes',
      title: 'Volcanoes, probably',
      tag: 'theory',
      story: [
        'Some astronomers think that there are volcanoes all over this planet.',
        'Io, a moon of Jupiter, gets kneaded in the same way, and it has hundreds of volcanoes.',
        'But nobody has seen one here yet.',
      ],
      compare: 'Some fountains of lava on Io are dozens of kilometers high. No passenger plane flies up there.',
      sources: ['nasaLp79118', 'nasaIo'],
      find: 'easy',
      clue: 'On the block of dark stone, somebody has brought a science project from school.',
      look: 'toy-volcano',
      x: 2400,
    },
    {
      id: 'lp-791-18-d/big-neighbor',
      title: 'The big neighbor',
      tag: 'measured',
      story: [
        'The next planet is about two and a half times as wide as Earth.',
        'About every six days, it comes as close as 1.45 million km.',
        'That sounds far, but then it looks more than twice as wide as our Moon.',
      ],
      compare: 'It is like a neighbor who comes by every week and always slams the door.',
      sources: ['greklekMcKeon2025', 'nasaMoonFacts'],
      find: 'easy',
      clue: 'Behind the creeks of lava, a telescope on a hill looks at something huge.',
      look: 'big-neighbor',
      x: 4050,
    },
    {
      id: 'lp-791-18-d/night-rain',
      title: 'Rain on the night side',
      tag: 'theory',
      story: [
        'This planet probably always shows the same side to its star, and that side is too hot for water.',
        'But volcanoes blow out a lot of gas, and that could give the planet air.',
        'Then water could turn into drops on the cool night side.',
      ],
      compare: 'It is like steam in a bathroom. It turns into drops where it is cooler, on the mirror.',
      sources: ['nasaLp79118'],
      find: 'explore',
      clue: 'Climb the last cliff on the right side. Up there, somebody has thought of the weather.',
      look: 'umbrella',
      x: 7400,
    },
    {
      id: 'lp-791-18-d/organ',
      title: 'The stone organ',
      tag: 'imagined',
      story: [
        'We made this one up.',
        'What if the hot gas of a volcano came out of stone pipes, some long and some short?',
        'Then the whole planet could play a song before every eruption.',
      ],
      compare: 'Blow over an empty bottle, and then over one that is half full. It is the same trick.',
      sources: [],
      find: 'explore',
      clue: 'To the left of the ship, climb up the wall. Can you hear it?',
      look: 'organ-pipes',
      x: 190,
      y: 420,
    },
  ],
  notes: [
    'Nobody has found air or volcanoes here yet. That needs a lot of time with a big space telescope.',
  ],
  artNotes: [
    'Nobody has seen the ground here. The landscape, the volcano, the singing stones and all animals are our invention.',
    'We drew the star and the big neighbor larger than life. In the real sky, the star would look about 9 times as wide as our Sun does from Earth.',
    'The neighbor is at its closest when it stands on the other side of the sky than the star. So you could see both of them only from the edge between day and night. That is where we have landed.',
  ],
  noteSources: ['nasaLp79118', 'nasaSun'],
};
