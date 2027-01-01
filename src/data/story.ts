import { CAMPS, type Keepsake } from './camps';
import type { Planet } from './types';

/**
 * The story of the whole game, in one place.
 *
 * Forty years ago, Lima flew out here alone. On nine planets she built nine machines,
 * so that nobody after her would ever be lost. Then she went silent. Every machine
 * that works again plays one message of hers, and lights up one light of nine.
 *
 * All of this is imagined. The planets are real, and so is the reason why Lima has
 * only finished one cup of tea: time really runs slower where gravity is stronger.
 *
 * Nothing in here may give away what is waiting at the end. MEETING is the exception.
 */

export const LIMA = 'Lima';
/** The name of the game. The opening ends with it. */
export const TITLE = 'Gargantua';
/** What all of it is for. It is on the screen from the first minute to the last. */
export const QUEST = 'Find Lima';

/** What Lima left behind on one planet. */
export interface Message {
  planetId: Planet['id'];
  /** One thought at a time. Each of them has to fit into two short lines. */
  said: readonly string[];
  /** The ship has something to add. Only where it matters. */
  ship?: string;
}

/** Her messages, in the order of her journey. Each one says where she flew next. */
export const MESSAGES: readonly Message[] = [
  {
    planetId: 'trappist-1e',
    said: [
      'Did my star throw a tantrum? It does that. Sorry!',
      'I am flying on to TRAPPIST-1 h. Follow me, and bring a scarf.',
    ],
  },
  {
    planetId: 'trappist-1h',
    said: [
      'I built this telescope to look for home. I found it! It is one very small dot.',
      'Then the grumpy one in the lake sat on my lunch. So I am off to TRAPPIST-1 g.',
    ],
    ship: 'That was forty years ago. She must be very old by now.',
  },
  {
    planetId: 'trappist-1g',
    said: [
      'This windmill makes power for whoever comes next. That is you. Hello, you!',
      'The wind stole my hat. I will look for it in the sea on TRAPPIST-1 f.',
    ],
  },
  {
    planetId: 'trappist-1f',
    said: [
      'It is so dark down here that I sang to myself. And something in the dark sang back.',
      'So I left a light on for it. Now I need some sun. TRAPPIST-1 b!',
    ],
  },
  {
    planetId: 'trappist-1b',
    said: [
      'The giants let me sit in the shade of their hats. We did not talk. It was nice.',
      'But look at the sky: a few stars are in the wrong place! I will check from 55 Cancri e.',
    ],
  },
  {
    planetId: '55-cancri-e',
    said: [
      'I cooled down a whole lake of lava, and the worm got very angry. Sorry, worm!',
      'Those stars are still in the wrong place. I can see them better from LHS 1140 b.',
    ],
  },
  {
    planetId: 'lhs-1140-b',
    said: [
      'I hung up these bells so that somebody would hear me. The great ray comes to listen.',
      'Now I want to listen, too. LP 791-18 d is a good place for a very big ear.',
    ],
  },
  {
    planetId: 'lp-791-18-d',
    said: [
      'I can hear everything with this ear! Only one place out there makes no sound at all.',
      'Nobody has ever been there. The last stop on the way is HD 189733 b.',
    ],
  },
  {
    planetId: 'hd-189733-b',
    said: [
      'This is my last machine. Together, all nine of them know the way to me.',
      'If you came this far, you are as curious as I am. Come and find me! I will make tea.',
    ],
    ship: 'All nine point to the same spot. There is nothing there.',
  },
];

/** The very first time that somebody hears her voice. The sky goes dark for it. */
export const FIRST_WORDS: readonly string[] = [
  'Hello? Is this thing on? Oh good, it blinks.',
  'I am Lima. I built this station. If you can hear me, you fixed it. Thank you!',
  'My antenna knows where I flew next. But first, look up. This is my favorite part.',
];

/** What the game tells before it begins: one short sentence at a time. */
export const OPENING: readonly string[] = [
  'Forty years ago, Lima flew out here all alone.',
  'On nine planets, she built nine machines, so that nobody after her would be lost.',
  'Then she went silent, and her lights went out.',
  'Tonight, one of them blinked.',
];

export type Voice = 'lima' | 'you' | 'ship';

export interface Line {
  who: Voice;
  text: string;
  /** What happens as soon as this line has been said. */
  then?: 'gives-back' | 'sits-down';
}

/** At the very end, from ship to ship. Only here may somebody say what it is. */
export const MEETING: readonly Line[] = [
  { who: 'lima', text: 'Oh! A visitor. That was quick.' },
  { who: 'you', text: 'Quick? People have looked for you for forty years.' },
  { who: 'lima', text: 'Forty years? I only sent that call this afternoon!' },
  { who: 'ship', text: 'It is the black hole. This close to it, time runs slower.' },
  { who: 'lima', text: 'Then you have come a very long way. Come in! My tea is still warm.' },
];

/**
 * And then inside of her ship, next to an empty cushion that you know well.
 *
 * @param things what you have found at her camps, in the order of her journey
 */
export function insideTalk(things: readonly Keepsake[]): Line[] {
  const last = things.at(-1);
  const hasAll = things.length === CAMPS.length;
  const thanks = hasAll
    ? 'You sat at every one of my camps! And you brought the tea. I only had enough for one cup.'
    : last?.id === 'tea'
      ? 'My tea! I only had enough left for one cup.'
      : `My ${last?.name}! And I have looked everywhere.`;
  return [
    ...(last
      ? ([
          { who: 'you', text: things.length === 1 ? 'You forgot something on the way.' : 'You forgot a few things on the way.', then: 'gives-back' },
          { who: 'lima', text: thanks },
        ] as const)
      : []),
    { who: 'lima', text: 'And you came all this way, just to find me?' },
    { who: 'you', text: 'All the way.' },
    { who: 'lima', text: 'Then nobody out here is alone any more. Sit down. There is tea for two.', then: 'sits-down' },
  ];
}

/** What Lima left on this planet. */
export function messageOf(planetId: Planet['id']): Message {
  const message = MESSAGES.find((it) => it.planetId === planetId);
  if (!message) throw new Error(`Lima has never been on ${planetId}.`);
  return message;
}
