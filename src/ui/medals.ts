import { MEDALS, type Medal } from '../logic/adventure/medals';
import { clockText } from '../logic/format';
import '../styles/medals.css';
import { el } from './dom';
import { picture, svg } from './svg';

/** What is on each medal: a ship, a heart, a comet and a crystal. */
const SIGNS: Readonly<Record<Medal, string>> = {
  flight: 'M50 25a17 17 0 0 1 17 17v9l8 17-17-8H42l-17 8 8-17v-9a17 17 0 0 1 17-17Z',
  unhurt: 'M50 72C22 54 28 32 40 32 46 32 50 36 50 41 50 36 54 32 60 32 72 32 78 54 50 72Z',
  swift: 'M66 34A11 11 0 1 1 66 56 11 11 0 1 1 66 34ZM54 34 20 30 51 42 16 46 51 52 26 62 57 57Z',
  crystals: 'M50 24 66 42 54 76 34 60 37 40Z',
};

/** What to do for it, in two words or three. */
const wordsFor = (medal: Medal, swift: number): string =>
  ({ flight: 'Clean flight', unhurt: 'No scratch', swift: `Under ${clockText(swift)}`, crystals: 'All shards' })[medal];

function medalPicture(medal: Medal): SVGSVGElement {
  return picture(
    '0 0 100 100',
    'medal__picture',
    svg('circle', { cx: 50, cy: 50, r: 46, class: 'medal__rim' }),
    svg('circle', { cx: 50, cy: 50, r: 37, class: 'medal__face' }),
    svg('path', { d: SIGNS[medal], class: 'medal__sign' }),
  );
}

/**
 * The four medals of a planet. The ones that are still missing are only outlines,
 * with the same words below, so everybody can see what there is to win.
 *
 * @param fresh the ones that were won just now
 */
export function medalRow(earned: ReadonlySet<Medal>, swift: number, fresh: ReadonlySet<Medal> = new Set()): HTMLElement {
  return el(
    'ul',
    { className: 'medals' },
    ...MEDALS.map((medal) => {
      const classes = ['medal', earned.has(medal) && 'medal--won', fresh.has(medal) && 'medal--fresh'];
      return el(
        'li',
        { className: classes.filter(Boolean).join(' ') },
        medalPicture(medal),
        el('span', { text: wordsFor(medal, swift) }),
        el('span', { className: 'hidden-text', text: earned.has(medal) ? ': won' : ': not yet' }),
      );
    }),
  );
}
