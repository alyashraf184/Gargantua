import { FINALE, FINALE_SOURCES, type FinalePart } from '../data/finale';
import type { SaveStore } from '../logic/save';
import '../styles/finale.css';
import { el } from '../ui/dom';
import type { ExtraPage } from '../ui/logbook';
import { tagBadge } from '../ui/tag';

/** One half of the final entry: its tag, its sentences and its sources. */
export function finalePart({ tag, story, sources }: FinalePart): HTMLElement {
  return el(
    'section',
    { className: `finale-part finale-part--${tag}` },
    tagBadge(tag),
    ...story.map((line) => el('p', { className: 'story', text: line })),
    sources.length > 0 &&
      el(
        'ul',
        { className: 'finale-sources', attributes: { 'aria-label': 'Sources' } },
        ...sources.map((key) => el('li', {}, sourceLink(key))),
      ),
  );
}

function sourceLink(key: string): HTMLAnchorElement {
  const source = FINALE_SOURCES[key];
  if (!source) throw new Error(`There is no source called "${key}".`);
  return el('a', {
    text: source.name,
    // Open in a new tab, and do not let that page reach back into the game.
    attributes: { href: source.url, target: '_blank', rel: 'noopener noreferrer' },
  });
}

/** Extra tabs for the logbook. Only players who have been all the way to the end get one. */
export function bonusPages({ endingSeen }: Pick<SaveStore, 'endingSeen'>): ExtraPage[] {
  return endingSeen ? [{ id: 'gargantua', label: FINALE.title, build: buildBonusPage }] : [];
}

/** The extra logbook page itself. */
export function buildBonusPage(): HTMLElement {
  return el(
    'article',
    { className: 'bonus-page' },
    el('p', { className: 'eyebrow', text: FINALE.countNote }),
    el('h2', { className: 'heading', text: FINALE.title }),
    el('div', { className: 'finale-parts' }, finalePart(FINALE.measured), finalePart(FINALE.imagined)),
    el('p', { className: 'finale-compare', text: FINALE.compare }),
  );
}
