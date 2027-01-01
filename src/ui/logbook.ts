import { PLANETS, systemOf } from '../data/planets';
import { countFound } from '../logic/progress';
import type { Services } from '../services';
import '../styles/logbook.css';
import { agateSlice, STONE } from './agate';
import { button, el } from './dom';
import { Globe } from './globe';
import { planetPage, type PageTools } from './logbookPage';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

/** A page that does not belong to a planet. */
export interface ExtraPage {
  id: string;
  label: string;
  build(): HTMLElement;
}

export interface LogbookOptions {
  /** The page to open first. */
  planetId?: string;
  /** More pages, shown after the planets. */
  extraPages?: readonly ExtraPage[];
  onClose(): void;
}

interface Page {
  id: string;
  /** The whole name, for screen readers. */
  label: string;
  /** What the tab says. The tabs of all planets of one star share a heading. */
  short: string;
  star?: string;
  progress: string;
  /** Something new was found there. */
  isNew: boolean;
  stone: SVGSVGElement;
  build(): HTMLElement;
}

/** The only globe of the game. It is made as soon as somebody opens the logbook. */
let globe: Globe | undefined;

function allPages(app: Services, extraPages: LogbookOptions['extraPages'] = []): Page[] {
  const { scans, unread } = app.save;
  const isStill = (): boolean => app.settings.values.reducedMotion;
  globe ??= new Globe(
    isStill,
    ({ yearDays }, strength) => app.audio.play('orbit', { year: yearDays.value, nearness: 0.4 + 0.6 * strength }),
  );
  const ours = globe;
  const tools: PageTools = {
    get globe() {
      return ours.works ? ours : undefined;
    },
    isCalm: app.settings.values.calmMode,
    isStill,
    onPick: () => app.audio.play('page'),
  };
  return [
    ...PLANETS.map((planet) => {
      const star = systemOf(planet).name;
      return {
        id: planet.id,
        label: planet.name,
        // Planets are called like their star, plus one letter.
        short: planet.name.replace(star, '').trim(),
        star,
        progress: `${countFound(planet, scans)}/${planet.targets.length}`,
        isNew: planet.targets.some(({ id }) => unread.has(id)),
        stone: agateSlice(STONE[planet.terrain], planet.visitOrder * 1.9),
        build: () => planetPage(planet, app.save, tools),
      };
    }),
    ...extraPages.map((page) => ({
      ...page,
      short: page.label,
      progress: '',
      isNew: false,
      stone: agateSlice(STONE.plain, 2.6),
    })),
  ];
}

/** Puts tabs that belong to the same star below one heading. */
function groupByStar(pages: readonly Page[], tabs: readonly HTMLElement[]): HTMLElement[] {
  const groups: { star?: string; tabs: HTMLElement[] }[] = [];
  pages.forEach(({ star }, i) => {
    const last = groups.at(-1);
    if (last && last.star === star) last.tabs.push(tabs[i]);
    else groups.push({ star, tabs: [tabs[i]] });
  });
  return groups.map(({ star = '', tabs: own }) =>
    el(
      'div',
      { className: 'logbook__group', attributes: { role: 'presentation' } },
      // Every tab already tells screen readers its whole name.
      el('span', { className: 'logbook__star', text: star, attributes: { 'aria-hidden': 'true' } }),
      el('div', { className: 'logbook__row', attributes: { role: 'presentation' } }, ...own),
    ),
  );
}

function keyHint(keys: readonly string[], text: string): HTMLElement {
  return el('span', {}, ...keys.map((key) => el('kbd', { text: key })), text);
}

export function openLogbook(app: Services, options: LogbookOptions): MenuHandle {
  const pages = allPages(app, options.extraPages);
  let current = -1;

  const paper = el('div', {
    className: 'logbook__paper',
    attributes: { id: 'logbook-paper', role: 'tabpanel', tabindex: '0', 'data-autofocus': '' },
  });

  const show = (index: number): void => {
    const page = pages[index];
    if (!page || index === current) return;
    if (current !== -1) app.audio.play('page');
    // Like paper: the next page comes from the right, and the one before from the left.
    paper.style.setProperty('--from', current === -1 ? '0px' : index > current ? '56px' : '-56px');
    current = index;
    tabs[index]?.classList.remove('logbook__tab--new');
    tabs.forEach((tab, i) => tab.setAttribute('aria-selected', String(i === index)));
    paper.setAttribute('aria-label', page.label);
    paper.replaceChildren(page.build());
    paper.scrollTop = 0;
  };

  const tabs = pages.map((page, index) =>
    el(
      'button',
      {
        className: page.isNew ? 'logbook__tab logbook__tab--new' : 'logbook__tab',
        attributes: {
          type: 'button',
          role: 'tab',
          'aria-controls': 'logbook-paper',
          'aria-label': `${page.label} ${page.progress}`.trim(),
        },
        onClick: () => show(index),
      },
      page.stone,
      el(
        'span',
        { className: 'logbook__name' },
        page.short,
        el('span', { className: 'logbook__count', text: page.progress }),
      ),
    ),
  );

  const close = (): void => {
    handle.close();
    app.audio.play('close');
    options.onClose();
  };
  const closeButton = button('Close', close, 'button button--small');
  closeButton.append(el('kbd', { text: 'L', attributes: { 'aria-hidden': 'true' } }));

  const sheet = windowSheet(
    { label: 'Logbook', className: 'logbook' },
    el(
      'div',
      { className: 'logbook__top' },
      el('div', { className: 'logbook__tabs', attributes: { role: 'tablist' } }, ...groupByStar(pages, tabs)),
      closeButton,
    ),
    paper,
    el(
      'p',
      { className: 'logbook__keys' },
      keyHint(['←', '→'], 'turn the page'),
      keyHint(['↑', '↓'], 'read on'),
      keyHint(['Tab'], 'open things'),
      // Nobody should read in a hurry.
      el('span', { className: 'logbook__waits', text: 'The world waits while you read.' }),
    ),
  );

  const first = pages.findIndex(({ id }) => id === options.planetId);
  show(Math.max(0, first));

  /** Turning the page keeps the focus on the tabs if it was there. */
  const turn = (step: number): void => {
    const next = current + step;
    if (tabs.some((tab) => tab === document.activeElement)) tabs[next]?.focus();
    show(next);
  };

  const handle = app.ui.openMenu(sheet, {
    onEscape: close,
    scrollArea: paper,
    onKey: (code) => {
      if (code === 'KeyL') close();
      else if (code === 'ArrowLeft' || code === 'KeyA') turn(-1);
      else if (code === 'ArrowRight' || code === 'KeyD') turn(1);
      else return false;
      return true;
    },
  });
  app.audio.play('open');
  return handle;
}
