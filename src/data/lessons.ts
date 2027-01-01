/**
 * Everything that the game explains. Each lesson comes exactly once: in the moment when you meet the
 * thing for the first time. The world stands still until you have read it.
 *
 * Two short sentences are enough. The first one says what it is, and the second one what you can do.
 */
export interface Lesson {
  title: string;
  text: string;
  /** The key that it is about, and what it does. Pressing it goes on and does it right away. */
  press?: { key: 'R' | 'F'; word: string };
  /** Other keys that belong to it. They are only shown. */
  keys?: readonly string[];
}

export const LESSONS = {
  map: {
    title: 'Your first stop',
    text: 'Here begins the way of Lima. Every planet that you finish opens the next one.',
  },
  workshop: {
    title: 'You can build something',
    text: 'You have enough shards for better gear. The workshop is up here, whenever you like.',
  },
  flight: {
    title: 'You are the pilot',
    text: 'Steer around the rocks. Fly to the right to go faster. After a crash, you go on from the last ring.',
    keys: ['W', 'S', 'A', 'D'],
  },
  landing: {
    title: 'Land softly',
    text: 'Keep the ship upright between the two lamps. Fire the engine in short bursts, to fall slowly.',
    keys: ['W', 'A', 'D'],
  },
  'dream-wall': {
    title: 'This wall is only a dream',
    text: 'Somebody imagined it. Look at the truth, and you can walk right through it.',
    press: { key: 'R', word: 'Look at the truth' },
  },
  'dream-stone': {
    title: 'A stone that is only a dream',
    text: 'It carries you, because you believe in it. But in Reality View it is gone, and you would fall.',
  },
  'light-path': {
    title: 'Something shimmers here',
    text: 'Telescopes have measured a curve of light in this place. In Reality View, you can ride on it.',
    press: { key: 'R', word: 'Look at the truth' },
  },
  stone: {
    title: 'A singing stone',
    text: 'It sings when you touch it, and it remembers you. If something goes wrong, you wake up here.',
  },
  hurt: {
    title: 'You have lost a heart',
    text: 'Your hearts are in the corner at the top. Next to your ship or a singing stone, they come back.',
  },
  energy: {
    title: 'Your suit is tired',
    text: 'The pulse and Reality View need energy. Wait for a moment, and it comes back by itself.',
  },
  heat: {
    title: 'It is too hot here',
    text: 'The new bar shows how long your suit can take it. In the shade, it recovers quickly.',
  },
  cold: {
    title: 'It is too cold here',
    text: 'The new bar shows how long your suit can take it. In a warm place, it recovers quickly.',
  },
  air: {
    title: 'Your air is running low',
    text: 'The new bar shows how much is left. Big bubbles and the surface fill it up again.',
  },
  swim: {
    title: 'Deep water',
    text: 'Your suit can dive. Swim up and down, and come back before your air is used up.',
    keys: ['Space', 'S'],
  },
  fly: {
    title: 'There is no ground',
    text: 'But the air is so thick that it carries your small wings. Fly up and down.',
    keys: ['Space', 'S'],
  },
  jetpack: {
    title: 'Your new jetpack',
    text: 'Jump, press the key again in the air, and hold it. The flame needs energy.',
    keys: ['Space'],
  },
  wishling: {
    title: 'A wishling',
    text: 'It only wants a hug, but it bursts with joy, and that hurts. Blow its seeds away.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  seeds: {
    title: 'Its seeds can carry you',
    text: 'Jump into them, and press the key again in the air. Then you hold on to one and float away.',
    keys: ['Space', 'Space'],
  },
  moth: {
    title: 'A lamp moth',
    text: 'It is in love with the light of your helmet. When it glows, it dives. A pulse makes it dizzy.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  skater: {
    title: 'A skater',
    text: 'It rolls itself up and slides over the ice. Jump over it, or make it dizzy with a pulse.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  leaper: {
    title: 'A leaper lives in there',
    text: 'First you see bubbles, and then it jumps out. Wait until it is back, and go on.',
  },
  tumbler: {
    title: 'A tumbler',
    text: 'It loves storms and rolls along with them. Jump over it, or make it dizzy with a pulse.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  lantern: {
    title: 'A jelly with a light',
    text: 'It only floats up and down, but it stings. Swim around it, or make it dizzy with a pulse.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  eel: {
    title: 'An eel lives in this hole',
    text: 'If its eyes get bright, it shoots out. Keep away from the hole, or make it dizzy with a pulse.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  parasol: {
    title: 'A gentle giant',
    text: 'It does nothing to anybody, and its hat gives shade. Walk along with it.',
  },
  guardian: {
    title: 'Somebody big lives here',
    text: 'Dodge until little stars fly around its head. Then go close, and send a pulse.',
    keys: ['F'],
  },
  flare: {
    title: 'A flare is coming',
    text: 'In a moment, the light of the star will burn. Go into the shade, and wait there until it is over.',
  },
  eruption: {
    title: 'The volcano wakes up',
    text: 'Soon, burning stones will fall everywhere. Only a roof above your head helps.',
  },
  glass: {
    title: 'The wind brings glass',
    text: 'It flies sideways, in long lines. Hide behind something big, or dodge the lines.',
  },
  gust: {
    title: 'A big gust is coming',
    text: 'The wind socks show it. Jump as soon as it is here, and it carries you very far.',
    keys: ['Space'],
  },
  'rising-air': {
    title: 'The air rises here',
    text: 'Jump into it, and it carries you up like an elevator.',
    keys: ['Space'],
  },
  geyser: {
    title: 'A geyser',
    text: 'When it bubbles, step on it. In the next moment, it throws you high into the air.',
  },
  'thin-ground': {
    title: 'This will not hold for long',
    text: 'It cracks under your boots, and then it falls. Keep moving. It grows back after a while.',
  },
  floe: {
    title: 'Ice that swims',
    text: 'All floes drift at the same time. Wait until one comes to you, and then step on it.',
  },
  escape: {
    title: 'Now run!',
    text: 'The arrow shows you the way. Everything else can wait.',
  },
  turned: {
    title: 'It looks in the wrong direction',
    text: 'Stand next to it and hold the key, until it has turned around.',
    keys: ['E'],
  },
  blown: {
    title: 'The wind plays with it',
    text: 'It flies from here to another place, and back again. Wait where it lands.',
  },
  guided: {
    title: 'A small light shows the way',
    text: 'Follow it. It waits for you if you are slow.',
  },
  folded: {
    title: 'It is folded up',
    text: 'Only a pulse can open it. Go close, and try it.',
    press: { key: 'F', word: 'Send a pulse' },
  },
  melting: {
    title: 'It will melt in your hands',
    text: 'As soon as you take the first one, the clock runs. So remember the way back.',
  },
  hanging: {
    title: 'It hangs up high',
    text: 'Jump against it from below, and it rings.',
    keys: ['Space'],
  },
  hidden: {
    title: 'Something is hidden here',
    text: 'Nobody can see it, but you can hear it. The louder it gets, the closer you are.',
  },
  circling: {
    title: 'It flies in circles',
    text: 'Look at its way first, and then fly into it.',
  },
} as const satisfies Readonly<Record<string, Lesson>>;

export type LessonId = keyof typeof LESSONS;

/** What the saved game remembers about a lesson. */
export const lessonId = (id: LessonId): string => `lesson/${id}`;
