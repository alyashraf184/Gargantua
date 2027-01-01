import type { DangerNote } from '../data/adventure';
import { adventureOf } from '../data/adventures';
import { teaId } from '../data/camps';
import { flightOf } from '../data/flights';
import { systemOf } from '../data/planets';
import type { Planet, ScanTarget, Tag } from '../data/types';
import { isMissionDone, shardsFound } from '../logic/adventure/saved';
import { flightShardsFound, SHARDS_PER_FLIGHT } from '../logic/flight/saved';
import type { SaveStore } from '../logic/save';
import { countAwake } from '../logic/stones';
import '../styles/logbookPage.css';
import { agateSlice, STONE } from './agate';
import { el, type Child } from './dom';
import type { Globe } from './globe';
import { lettering } from './lettering';
import { PageSources } from './logbookSources';
import { statsFor, type Stat } from './logbookStats';
import { framedLook } from './lookPicture';
import { shardIcon } from './shardIcon';
import { picture, svg } from './svg';
import { TAG_INFO, tagBadge, tagIcon } from './tag';

/** The parts of a saved game that a page needs. */
type Progress = Pick<SaveStore, 'scans' | 'stones' | 'shards' | 'steps' | 'unread'>;

export interface PageTools {
  /** Missing if this computer cannot draw it. Then a slice of stone takes its place. */
  globe: Globe | undefined;
  /** True leaves out dangers and missions, because there are none. */
  isCalm: boolean;
  /** Reduced motion: nothing glides. */
  isStill(): boolean;
  /** Somebody looks at another discovery or number. */
  onPick(): void;
}

/** A part of the page that is folded together until somebody wants to read it. */
function fold(title: string, ...children: Child[]): HTMLElement {
  return el(
    'details',
    { className: 'fold' },
    el('summary', { className: 'fold__title', text: title }),
    el('div', { className: 'fold__inside' }, ...children),
  );
}

const paragraphs = (texts: readonly string[]): HTMLElement[] => texts.map((text) => el('p', { text }));

/* ---- The top: its name, what you have done there, and the planet itself ---- */

const STAR = 'M0-9Q1.4-1.4 9 0Q1.4 1.4 0 9Q-1.4 1.4-9 0Q-1.4-1.4 0-9Z';
const NOTE = 'M-3 6V-6L6-8V4M-3 6A3 2.4 0 1 1-6.4 4.2 3 2.4 0 0 1-3 6M6 4A3 2.4 0 1 1 2.6 2.2 3 2.4 0 0 1 6 4';

const CUP = 'M-7-4H4V3Q4 7-1.5 7T-7 3ZM4-2.5Q8.5-2.5 8.5.5T4 3.5V1.6Q6.4 1.8 6.4.5T4-.6ZM-4-9Q-2.6-7.5-4-6M0-9Q1.4-7.5 0-6';

function chip(sign: Node, text: string, isDone = false): HTMLElement {
  return el('li', { className: isDone ? 'chip chip--done' : 'chip' }, sign, text);
}

function header(planet: Planet, save: Progress, { globe, isCalm }: PageTools): HTMLElement {
  const adventure = isCalm ? undefined : adventureOf(planet.id);
  const chips: HTMLElement[] = [];
  if (adventure) {
    const isDone = isMissionDone(planet, adventure, save.steps);
    chips.push(chip(picture('-10 -10 20 20', 'chip__star', svg('path', { d: STAR })), adventure.mission.title, isDone));
    const found = shardsFound(planet, adventure, save.shards).length + flightShardsFound(planet, save.shards).length;
    const total = adventure.shards.length + (flightOf(planet.id) ? SHARDS_PER_FLIGHT : 0);
    chips.push(chip(shardIcon(), `${found} of ${total} shards`, found === total));
  }
  // The stones stay a secret until the first one sings.
  const singing = countAwake(planet, save.stones);
  const { length } = planet.layout.stones;
  if (singing > 0) {
    const note = picture('-10 -10 20 20', 'chip__note', svg('path', { d: NOTE }));
    chips.push(chip(note, singing === length ? 'All of its stones sing' : `${singing} of ${length} stones sing`, singing === length));
  }
  if (save.steps.has(teaId(planet.id))) {
    chips.push(chip(picture('-10 -10 20 20', 'chip__note', svg('path', { d: CUP })), 'Tea at her camp', true));
  }
  const stone = agateSlice(STONE[planet.terrain], planet.visitOrder * 1.9);
  globe?.show(planet);
  return el(
    'header',
    { className: 'page__header' },
    el(
      'div',
      {},
      el('h2', {}, lettering(planet.name)),
      el('p', { className: 'page__nickname', text: planet.nickname }),
      el('ul', { className: 'page__chips' }, ...chips),
    ),
    globe ? globe.element : stone,
  );
}

/* ---- The five discoveries, as a small collection ---- */

function foundPanel(target: ScanTarget, sources: PageSources): HTMLElement {
  return el(
    'div',
    { className: 'find' },
    framedLook(target.look, target.tag),
    el(
      'div',
      { className: 'find__words' },
      el(
        'p',
        { className: 'find__proof' },
        tagBadge(target.tag),
        ...target.sources.map((key) => sources.link(key, `“${target.title}”`)),
      ),
      el('h4', { className: 'heading', text: target.title }),
      el('p', { className: 'story', text: target.story.join(' ') }),
      el('p', { className: 'story find__compare', text: target.compare }),
    ),
  );
}

/** Only a dark shape and a clue. Its title and sources would spoil the surprise. */
function hiddenPanel(target: ScanTarget): HTMLElement {
  return el(
    'div',
    { className: 'find find--hidden' },
    framedLook(target.look, 'hidden'),
    el(
      'div',
      { className: 'find__words' },
      el('p', { className: 'eyebrow', text: 'Not found yet' }),
      el('p', { className: 'story', text: target.clue }),
    ),
  );
}

function collection(planet: Planet, { scans, unread }: Progress, sources: PageSources, { onPick, isStill }: PageTools): HTMLElement {
  const { targets } = planet;
  const found = targets.filter(({ id }) => scans.has(id));
  const isNew = new Set(targets.filter(({ id }) => unread.has(id)));
  for (const { id } of targets) unread.delete(id);
  const panels = targets.map((target) => (scans.has(target.id) ? foundPanel(target, sources) : hiddenPanel(target)));
  const panel = el('div', { className: 'gallery__panel', attributes: { 'aria-live': 'polite' } }, ...panels);
  const pick = (index: number): void => {
    items.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
    panels.forEach((panel, i) => (panel.hidden = i !== index));
  };
  const items = targets.map((target, index) => {
    const isFound = scans.has(target.id);
    const item = el(
      'button',
      {
        className: isFound ? 'gallery__item' : 'gallery__item gallery__item--hidden',
        attributes: { type: 'button' },
        onClick: () => {
          if (item.getAttribute('aria-pressed') === 'true') return;
          pick(index);
          onPick();
          // The whole story should be visible, without a jump.
          panel.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
        },
      },
      framedLook(target.look, isFound ? target.tag : 'hidden'),
      el('span', { className: 'gallery__name', text: isFound ? target.title : 'Not found yet' }),
      isNew.has(target) && el('span', { className: 'gallery__new', text: 'New' }),
    );
    item.style.setProperty('--turn', String(index));
    return item;
  });
  // The latest find is the one that somebody wants to read about.
  const newest = [...scans].reverse().find((id) => found.some((target) => target.id === id));
  pick(Math.max(0, targets.findIndex(({ id }) => id === newest)));
  return el(
    'section',
    { className: 'page__finds' },
    el('h3', { className: 'eyebrow page__title', text: `Discoveries · ${found.length} of ${targets.length}` }),
    el('div', { className: 'gallery' }, ...items),
    panel,
  );
}

/* ---- The numbers, one tile for each ---- */

function numbers(planet: Planet, sources: PageSources, onPick: () => void): HTMLElement {
  const stats = statsFor(planet);
  const note = el('div', { className: 'number-note', attributes: { 'aria-live': 'polite' } });
  const explain = ({ tag, notes: texts, also, source }: Stat): void => {
    note.replaceChildren(
      el('p', { className: 'find__proof' }, tagBadge(tag), sources.link(source, 'the numbers'), also ? el('span', { text: also }) : null),
      ...paragraphs(texts),
    );
  };
  const tiles = stats.map((stat, index) => {
    // Counts as used, even if nobody ever opens it.
    sources.add(stat.source, 'the numbers');
    const tile = el(
      'button',
      {
        className: 'number',
        attributes: { type: 'button', 'aria-pressed': String(index === 0) },
        onClick: () => {
          if (tile.getAttribute('aria-pressed') === 'true') return;
          for (const other of tiles) other.setAttribute('aria-pressed', String(other === tile));
          explain(stat);
          onPick();
        },
      },
      el('span', { className: 'number__label' }, stat.label, tagIcon(stat.tag)),
      el('span', { className: 'number__value', text: stat.value }),
    );
    return tile;
  });
  explain(stats[0]);
  return el(
    'section',
    { className: 'page__numbers' },
    el('h3', { className: 'eyebrow page__title', text: 'The numbers' }),
    el('div', { className: 'numbers' }, ...tiles),
    note,
  );
}

/* ---- Everything else is folded ---- */

function dangerEntry({ name, tag, text, sources: keys }: DangerNote, sources: PageSources): HTMLElement {
  return el(
    'div',
    { className: 'danger' },
    el('p', { className: 'find__proof' }, tagBadge(tag), ...keys.map((key) => sources.link(key, `“${name}”`))),
    el('h4', { className: 'danger__name', text: name }),
    el('p', { className: 'danger__text', text }),
  );
}

/** Real dangers and imagined ones, side by side, with their tags. */
function dangerFold(title: string, dangers: readonly DangerNote[], sources: PageSources): HTMLElement {
  return fold(title, el('div', { className: 'dangers' }, ...dangers.map((note) => dangerEntry(note, sources))));
}

function tagGuide(): HTMLElement {
  const tags: readonly Tag[] = ['measured', 'theory', 'imagined'];
  return fold(
    'How sure are we?',
    el('p', { text: 'Every number and every discovery wears one of three tags, so you always know what to trust.' }),
    ...tags.map((tag) => el('p', {}, tagBadge(tag), el('br'), TAG_INFO[tag].meaning)),
  );
}

/** Everything we know, and do not know, about one planet. */
export function planetPage(planet: Planet, save: Progress, tools: PageTools): HTMLElement {
  const adventure = tools.isCalm ? undefined : adventureOf(planet.id);
  const flight = tools.isCalm ? undefined : flightOf(planet.id);
  const sources = new PageSources();
  const top = header(planet, save, tools);

  // In the order in which they are read, so the numbers of the sources go up.
  const finds = collection(planet, save, sources, tools);
  const facts = numbers(planet, sources, tools.onPick);
  for (const key of planet.noteSources) sources.add(key, 'the notes');
  // These two are behind the pictures of the star and the sky.
  const { starRadiusSuns, planetsSource } = systemOf(planet);
  sources.add(starRadiusSuns.source, 'the size of the star');
  sources.add(planetsSource, 'the planets around it');
  const isMissing = planet.targets.some(({ id }) => !save.scans.has(id));

  return el(
    'article',
    { className: 'page' },
    top,
    finds,
    facts,
    el(
      'section',
      { className: 'page__folds' },
      adventure && dangerFold('What can hurt you here', adventure.dangers, sources),
      flight && dangerFold('On the way here', flight.notes, sources),
      planet.artNotes.length > 0 && fold('What we drew differently', ...paragraphs(planet.artNotes)),
      planet.notes.length > 0 && fold('What is still uncertain', ...paragraphs(planet.notes)),
      tagGuide(),
      fold(
        'Sources',
        sources.list(),
        isMissing && el('p', { className: 'soft', text: 'More sources appear here as you find more.' }),
      ),
    ),
  );
}
