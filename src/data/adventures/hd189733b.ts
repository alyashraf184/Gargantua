import type { Adventure } from '../adventure';

/** HD 189733 b: a sky without ground, glass that flies sideways, and somebody long and quick. */
export const hd189733bAdventure: Adventure = {
  brief: {
    news: 'No ground at all. Fly!',
    difficulty: 4,
  },
  mission: {
    title: 'The wind meter',
    steps: [
      {
        do: 'collect',
        look: 'cup',
        spots: [{ x: 2880, y: 1450 }, { x: 3820, y: 300 }, { x: 4400, y: 1010 }],
        text: 'Find the 3 wind cups',
        radio:
          'No ground anywhere! But your suit has small wings. Find three cups of an old wind meter. If glass comes, hide behind something big!',
      },
      {
        do: 'calm',
        text: 'Calm the storm eel',
        radio:
          'All three! The wind meter is to the right. But somebody long and shiny lives there. When she stares at you, move!',
      },
      {
        do: 'use',
        look: 'wind-meter',
        at: { x: 6480 },
        seconds: 1.2,
        hint: 'Hold to put the cups on',
        text: 'Put the cups on the wind meter',
        radio: 'All this wind had made her dizzy, poor thing. Now let us see how fast it really is.',
      },
      {
        do: 'reach',
        place: 'Harbor',
        x: 8740,
        chase: { with: 'squall', head: 700, speed: 215 },
        text: 'Outfly the wall of glass!',
        radio: 'Much too fast! A wall of glass is coming. Fly to the right!',
      },
    ],
    reward: 10,
    swift: 220,
    thanks: 'Safe! Now we know this wind. And I am afraid this wind knows us.',
  },
  shards: [
    // The nest, and everything around the ship.
    { x: 110 }, { x: 385, y: 450 }, { x: 1120, y: 420, isFlying: true }, { x: 1535 },
    // The first big piece of glass, and what is below and behind it.
    { x: 1925, y: 380 }, { x: 1660, y: 960, isFlying: true }, { x: 2225 }, { x: 2560, y: 980, isFlying: true },
    { x: 2820, y: 260 }, { x: 3210 }, { x: 3560, y: 860, isFlying: true }, { x: 3700, y: 300 },
    // The room of glass, and the deck that nobody likes.
    { x: 4250, y: 1010 }, { x: 4625 }, { x: 4750, y: 420 }, { x: 5190 },
    // The way to the harbor.
    { x: 7150, y: 420 }, { x: 7700, y: 800, isFlying: true }, { x: 8130, y: 560 }, { x: 8875 },
  ],
  creatures: [
    { kind: 'moth', x: 1640, y: 300 },
    { kind: 'moth', x: 3500, y: 330 },
    { kind: 'moth', x: 4060, y: 480 },
    { kind: 'lantern', x: 1140, y: 900, range: 120 },
    { kind: 'lantern', x: 2590, y: 820, range: 150 },
    { kind: 'lantern', x: 3530, y: 740, range: 170 },
    { kind: 'lantern', x: 7430, y: 580, range: 170 },
    { kind: 'eel', x: 1760, y: 560, facing: -1 },
    { kind: 'eel', x: 3640, y: 560, facing: -1 },
    { kind: 'eel', x: 4620, y: 580, facing: -1 },
  ],
  phantoms: [],
  phantomWalls: [{ x: 4120, width: 40, height: 160, foot: 1010 }],
  guardian: {
    look: 'eel',
    name: 'Storm eel',
    arena: { from: 5360, to: 6230 },
    home: 5800,
    floats: 580,
    rounds: [['dash'], ['dash', 'rain'], ['dash', 'rain', 'dash', 'dash']],
  },
  roofs: [],
  // High up, a quick stream of air blows to the right. Far below, a slower one blows back.
  winds: [
    { from: 900, to: 4500, push: 150, above: 330 },
    { from: 6700, to: 7500, push: 150, above: 400 },
    { from: 1100, to: 4080, push: -130, above: 1130, below: 900 },
  ],
  glass: { first: 16, every: 17, push: 105 },
  dangers: [
    {
      name: 'The wind',
      tag: 'measured',
      text: 'Astronomers have measured winds of about 8,690 km/h here. We made ours much slower, so that you can still fly against it.',
      sources: ['nasaFastWinds', 'louden2015'],
    },
    {
      name: 'Glass rain',
      tag: 'theory',
      text: 'There are tiny grains of quartz in the clouds, so it may rain glass. How big the pieces are, nobody knows. A real storm would not announce every line of them, either.',
      sources: ['nasaGlassRain', 'inglis2024'],
    },
    {
      name: 'The heat below',
      tag: 'imagined',
      text: 'It is far too hot for any space suit everywhere on this planet. We only let it get hot when you sink too deep.',
      sources: [],
    },
    {
      name: 'Moths, lanterns and eels',
      tag: 'imagined',
      text: 'We made up all of them. The eels live in holes in the glass, and they do not like visitors.',
      sources: [],
    },
    {
      name: 'The storm eel',
      tag: 'imagined',
      text: 'She is our invention. Before she shoots through the sky, she always looks for a moment. That is polite, for a storm.',
      sources: [],
    },
  ],
};
