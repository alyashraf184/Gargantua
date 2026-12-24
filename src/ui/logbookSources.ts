import { SOURCES } from '../data/planets';
import { el } from './dom';

/** A link to another website, always in a new tab so the game stays open. */
function outsideLink(key: string, text: string, className: string): HTMLElement {
  const source = SOURCES[key];
  return el('a', {
    className,
    text,
    attributes: {
      href: source?.url ?? '',
      title: source?.name ?? '',
      target: '_blank',
      // The other website cannot reach back into the game or see where you
      // came from.
      rel: 'noopener noreferrer',
    },
  });
}

/**
 * Collects every source used on one page. Each gets a number, in the order they
 * are used, and remembers what it was used for.
 */
export class PageSources {
  private readonly uses = new Map<string, Set<string>>();

  /** `usedFor` is shown in the list, such as "the numbers". */
  add(key: string, usedFor: string): void {
    const known = this.uses.get(key);
    if (known) known.add(usedFor);
    else this.uses.set(key, new Set([usedFor]));
  }

  /** Adds the source and returns a small link such as "source 2". */
  link(key: string, usedFor: string): HTMLElement {
    this.add(key, usedFor);
    const number = [...this.uses.keys()].indexOf(key) + 1;
    return outsideLink(key, `source ${number}`, 'source-link');
  }

  /** The full list. Call it last, when everything else has been added. */
  list(): HTMLElement {
    return el(
      'ol',
      { className: 'sources' },
      ...[...this.uses].map(([key, usedFor]) =>
        el(
          'li',
          {},
          outsideLink(key, SOURCES[key]?.name ?? key, 'sources__name'),
          el('p', { className: 'sources__use', text: `Used for: ${[...usedFor].join(', ')}` }),
        ),
      ),
    );
  }
}
