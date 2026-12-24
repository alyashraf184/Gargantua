import '../styles/lettering.css';
import { CAPITALS, PLANET_LETTERS } from './alphabet';
import { svg } from './svg';

/** Empty space between two letters, before their own `trim` is taken off. */
const LETTER_GAP = 30;
/** Banded letters are thicker, so they need more room. */
const EXTRA_GAP_FOR_BANDS = 14;
const SPACE_WIDTH = 32;
/** Room around the text for the thickness of the lines. */
const MARGIN = 10;
const HEIGHT = 100;
/** How far the tail of a small g hangs below the line. */
const TAIL = 32;

export interface LetteringPaths {
  /** Each letter with the distance it has to move to the right. */
  letters: readonly { path: string; x: number }[];
  width: number;
  height: number;
}

/**
 * The lines of a text, ready to draw. On a canvas: move right by `x`, then call
 * `context.stroke(new Path2D(path))`. Round line ends look best.
 */
export function letteringPaths(text: string, extraGap = 0): LetteringPaths {
  const letters: { path: string; x: number }[] = [];
  let x = 0;
  let right = 0;
  for (const word of text.split(' ')) {
    // Astronomers write a planet's letter small: "TRAPPIST-1 e". So do we.
    const isPlanetLetter = word in PLANET_LETTERS;
    for (const character of isPlanetLetter ? word : word.toUpperCase()) {
      const letter = (isPlanetLetter ? PLANET_LETTERS : CAPITALS)[character];
      if (!letter) continue;
      const [trimLeft, trimRight] = letter.trim ?? [0, 0];
      if (letters.length > 0) x -= trimLeft;
      letters.push({ path: letter.path, x });
      right = x + letter.width;
      x = right + LETTER_GAP + extraGap - trimRight;
    }
    x += SPACE_WIDTH;
  }
  return { letters, width: right, height: HEIGHT };
}

interface LetteringOptions {
  className?: string;
  /** Draws thin bands around every line, like the rings in a slice of agate. */
  banded?: boolean;
  /** Lets the letters write themselves, one after the other. */
  animated?: boolean;
}

/** Seconds between the start of one letter and the start of the next. */
const LETTER_DELAY = 0.1;

/** From the widest line at the back to the thinnest one in front. */
const BANDS = ['shadow', 'outer', 'gap', 'inner', 'gap-2', 'core'] as const;

/** A text in our own lettering. Its size and colors are set with CSS. */
export function lettering(text: string, options: LetteringOptions = {}): SVGSVGElement {
  const extraGap = options.banded ? EXTRA_GAP_FOR_BANDS : 0;
  const { letters, width, height } = letteringPaths(text, extraGap);
  const bottom = text.split(' ').includes('g') ? TAIL : 0;
  const drawLetters = (): SVGPathElement[] =>
    letters.map(({ path, x }, index) => {
      // pathLength tells the browser to count this line as exactly 1 long,
      // whatever its real length. The writing animation depends on it.
      const line = svg('path', { d: path, transform: `translate(${x} 0)`, pathLength: 1 });
      if (options.animated) line.style.animationDelay = `${0.3 + index * LETTER_DELAY}s`;
      return line;
    });
  const classes = ['lettering', options.animated && 'lettering--animated', options.className];

  return svg(
    'svg',
    {
      viewBox: [-MARGIN, -MARGIN, width + 2 * MARGIN, height + bottom + 2 * MARGIN].join(' '),
      class: classes.filter(Boolean).join(' '),
      role: 'img',
      'aria-label': text,
    },
    ...(options.banded
      ? BANDS.map((name) => svg('g', { class: `lettering__band--${name}` }, ...drawLetters()))
      : drawLetters()),
  );
}
