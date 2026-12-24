import { PLANETS } from '../data/planets';
import { countFound } from '../logic/progress';
import type { Services } from '../services';
import '../styles/logbook.css';
import { agateSlice, STONE } from './agate';
import { button, el } from './dom';
import { planetPage } from './logbookPage';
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
  label: string;
  /** Read out loud by screen readers after the label. */
  progress: string;
  stone: SVGSVGElement;
  build(): HTMLElement;
}

function allPages(app: Services, extraPages: LogbookOptions['extraPages'] = []): Page[] {
  const { scans } = app.save;
  return [
    ...PLANETS.map((planet) => ({
      id: planet.id,
      label: planet.name,
      progress: `${countFound(planet, scans)}/${planet.targets.length}`,
      stone: agateSlice(STONE[planet.terrain], planet.visitOrder * 1.9),
      build: () => planetPage(planet, app.save),
    })),
    ...extraPages.map((page) => ({
      ...page,
      progress: '',
      stone: agateSlice(STONE.plain, 2.6),
    })),
  ];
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
    if (current !== -1) app.audio.play('click');
    current = index;
    tabs.forEach((tab, i) => tab.setAttribute('aria-selected', String(i === index)));
    paper.setAttribute('aria-label', page.label);
    paper.replaceChildren(page.build());
    paper.scrollTop = 0;
  };

  const tabs = pages.map((page, index) =>
    el(
      'button',
      {
        className: 'logbook__tab',
        attributes: { type: 'button', role: 'tab', 'aria-controls': 'logbook-paper' },
        onClick: () => show(index),
      },
      page.stone,
      page.label,
      el('span', { className: 'logbook__count', text: page.progress }),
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
      el('div', { className: 'logbook__tabs', attributes: { role: 'tablist' } }, ...tabs),
      closeButton,
    ),
    paper,
    el(
      'p',
      { className: 'logbook__keys' },
      keyHint(['←', '→'], 'turn the page'),
      keyHint(['↑', '↓'], 'read on'),
      keyHint(['Tab'], 'jump to the links'),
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
