import type { Adventure, DangerNote } from '../data/adventure';
import { adventureOf } from '../data/adventures';
import { flightOf } from '../data/flights';
import { systemOf } from '../data/planets';
import type { Planet, ScanTarget, Tag } from '../data/types';
import { isMissionDone, shardsFound } from '../logic/adventure/saved';
import { flightShardsFound, SHARDS_PER_FLIGHT } from '../logic/flight/saved';
import { countFound } from '../logic/progress';
import type { SaveStore } from '../logic/save';
import { countAwake } from '../logic/stones';
import '../styles/logbookPage.css';
import { agateDivider, agateSlice, pebbles, STONE } from './agate';
import { el, type Child } from './dom';
import { lettering } from './lettering';
import { PageSources } from './logbookSources';
import { statsFor, type Stat } from './logbookStats';
import { framedLook } from './lookPicture';
import { TAG_INFO, tagBadge } from './tag';

function section(title: string, className: string, ...children: Child[]): HTMLElement {
  return el(
    'section',
    { className },
    el('h3', { className: 'eyebrow page__title', text: title }),
    ...children,
  );
}

/** A small heading with short paragraphs, or nothing at all if there are none. */
function notes(title: string, texts: readonly string[]): HTMLElement | null {
  if (texts.length === 0) return null;
  return section(title, 'page__notes', ...texts.map((text) => el('p', { text })));
}

function statRow(stat: Stat, sources: PageSources): HTMLElement {
  return el(
    'div',
    { className: 'stat' },
    el('dt', { text: stat.label }),
    el(
      'dd',
      { className: 'stat__value' },
      stat.value,
      stat.also ? el('span', { className: 'stat__also', text: stat.also }) : null,
    ),
    el(
      'dd',
      { className: 'stat__proof' },
      tagBadge(stat.tag),
      sources.link(stat.source, 'the numbers'),
    ),
    ...stat.notes.map((text) => el('dd', { className: 'stat__note', text })),
  );
}

function foundEntry(target: ScanTarget, sources: PageSources): HTMLElement {
  return el(
    'li',
    { className: 'entry' },
    framedLook(target.look, target.tag),
    el(
      'div',
      { className: 'entry__words' },
      el(
        'p',
        { className: 'entry__proof' },
        tagBadge(target.tag),
        ...target.sources.map((key) => sources.link(key, `“${target.title}”`)),
      ),
      el('h4', { className: 'heading', text: target.title }),
      el('p', { className: 'story', text: target.story.join(' ') }),
      el('p', { className: 'story entry__compare', text: target.compare }),
    ),
  );
}

/** Only a dark shape and a clue. Its title and sources would spoil the surprise. */
function hiddenEntry(target: ScanTarget): HTMLElement {
  return el(
    'li',
    { className: 'entry entry--hidden' },
    framedLook(target.look, 'hidden'),
    el(
      'div',
      { className: 'entry__words' },
      el('p', { className: 'eyebrow', text: 'Not found yet' }),
      el('p', { className: 'story', text: target.clue }),
    ),
  );
}

function dangerEntry({ name, tag, text, sources: keys }: DangerNote, sources: PageSources): HTMLElement {
  return el(
    'div',
    { className: 'danger' },
    el(
      'p',
      { className: 'entry__proof' },
      tagBadge(tag),
      ...keys.map((key) => sources.link(key, `“${name}”`)),
    ),
    el('h4', { className: 'danger__name', text: name }),
    el('p', { className: 'danger__text', text }),
  );
}

/** Real dangers and imagined ones, side by side, with their tags. */
function dangerSection(title: string, dangers: readonly DangerNote[], sources: PageSources): HTMLElement {
  const entries = dangers.map((note) => dangerEntry(note, sources));
  return section(title, '', el('div', { className: 'dangers' }, ...entries));
}

function tagGuide(): HTMLElement {
  const tags: readonly Tag[] = ['measured', 'theory', 'imagined'];
  return section(
    'How sure are we?',
    'page__tags',
    el('p', { text: 'Every number and every discovery wears one of three tags, so you always know what to trust.' }),
    ...tags.map((tag) => el('p', {}, tagBadge(tag), el('br'), TAG_INFO[tag].meaning)),
  );
}

/** The stones stay a secret until the first one sings. */
function songLine(planet: Planet, awake: ReadonlySet<string>): HTMLElement | null {
  const singing = countAwake(planet, awake);
  if (singing === 0) return null;
  const { length } = planet.layout.stones;
  const text = singing === length ? 'All of its stones sing' : `${singing} of ${length} stones sing`;
  return el('p', { className: 'page__song', text });
}

/** The parts of a saved game that a page needs. */
type Progress = Pick<SaveStore, 'scans' | 'stones' | 'shards' | 'steps'>;

function missionLines(planet: Planet, adventure: Adventure, save: Progress): HTMLElement[] {
  const { title } = adventure.mission;
  const isDone = isMissionDone(planet, adventure, save.steps);
  const shards = shardsFound(planet, adventure, save.shards).length;
  const onTheWay = flightShardsFound(planet, save.shards).length;
  const wayWords = flightOf(planet.id) ? `, and ${onTheWay} of ${SHARDS_PER_FLIGHT} on the way` : '';
  return [
    el('p', { text: `${isDone ? 'Mission done' : 'Mission'}: ${title}` }),
    el('p', { text: `${shards} of ${adventure.shards.length} shards${wayWords}` }),
  ];
}

function header(planet: Planet, adventure: Adventure | undefined, save: Progress): HTMLElement {
  const found = countFound(planet, save.scans);
  const total = planet.targets.length;
  return el(
    'header',
    { className: 'page__header' },
    el(
      'div',
      {},
      el('h2', {}, lettering(planet.name)),
      el('p', { className: 'page__nickname', text: planet.nickname }),
      el('p', { className: 'page__progress' }, pebbles(found, total), `${found} of ${total} found`),
      ...(adventure ? missionLines(planet, adventure, save) : []),
      songLine(planet, save.stones),
    ),
    agateSlice(STONE[planet.terrain], planet.visitOrder * 1.9),
  );
}

/**
 * Everything we know, and do not know, about one planet.
 *
 * @param isCalm true leaves out dangers and missions, because there are none
 */
export function planetPage(planet: Planet, save: Progress, isCalm: boolean): HTMLElement {
  const { scans } = save;
  const adventure = isCalm ? undefined : adventureOf(planet.id);
  const sources = new PageSources();
  const found = countFound(planet, scans);
  const total = planet.targets.length;

  const stats = statsFor(planet).map((stat) => statRow(stat, sources));
  for (const key of planet.noteSources) sources.add(key, 'the notes');
  // These two are behind the pictures of the star and the sky.
  const { starRadiusSuns, planetsSource } = systemOf(planet);
  sources.add(starRadiusSuns.source, 'the size of the star');
  sources.add(planetsSource, 'the planets around it');

  // In the order in which they are read, so the numbers of the sources go up.
  const entries = planet.targets.map((target) =>
    scans.has(target.id) ? foundEntry(target, sources) : hiddenEntry(target),
  );
  const dangers = adventure && dangerSection('What can hurt you here', adventure.dangers, sources);
  const flight = isCalm ? undefined : flightOf(planet.id);
  const way = flight && dangerSection('On the way here', flight.notes, sources);

  return el(
    'article',
    { className: 'page' },
    header(planet, adventure, save),
    el(
      'div',
      { className: 'page__facts' },
      section('The numbers', '', el('dl', {}, ...stats)),
      notes('What is still uncertain', planet.notes),
      notes('What we drew differently', planet.artNotes),
      tagGuide(),
    ),
    el(
      'div',
      { className: 'page__finds' },
      section('Discoveries', '', el('ul', {}, ...entries)),
      dangers,
      way,
    ),
    agateDivider(),
    section(
      'Sources',
      'page__sources',
      sources.list(),
      found < total &&
        el('p', { className: 'soft', text: 'More sources appear here as you find more.' }),
    ),
  );
}
