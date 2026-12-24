import type { ScanTarget } from '../data/types';
import type { Services } from '../services';
import '../styles/scanCard.css';
import { pebbles } from './agate';
import { button, el } from './dom';
import { framedLook } from './lookPicture';
import { TAG_INFO, tagBadge } from './tag';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

export interface ScanCardOptions {
  /** Discoveries on this planet, this one included. */
  found: number;
  total: number;
  /** False if the player already scanned this before. */
  isNew: boolean;
  onClose(): void;
}

/** The player may still be pressing keys from walking around. Wait a moment. */
const IGNORE_INPUT_MS = 350;

const CLOSE_KEYS = new Set(['KeyE', 'Space', 'Enter', 'NumpadEnter']);

function progressText({ found, total, isNew }: ScanCardOptions): string {
  if (!isNew) return 'Already in your logbook';
  if (found === total) return `All ${total} found on this planet!`;
  return `${found} of ${total} on this planet`;
}

/** What the player reads after a scan. Almost any key puts it away again. */
export function openScanCard(
  app: Services,
  target: ScanTarget,
  options: ScanCardOptions,
): MenuHandle {
  const readyAt = performance.now() + IGNORE_INPUT_MS;
  const close = (): void => {
    if (!handle.isOpen || performance.now() < readyAt) return;
    handle.close();
    app.audio.play('close');
    options.onClose();
  };

  // Clicking anywhere closes the card, so this button needs no work of its own.
  const next = button('Continue', () => {}, 'button button--main button--small');
  next.append(el('kbd', { text: 'E', attributes: { 'aria-hidden': 'true' } }));

  const sheet = windowSheet(
    { label: target.title, className: 'scan-card' },
    framedLook(target.look, target.tag),
    el(
      'div',
      { className: 'scan-card__words' },
      el(
        'p',
        { className: 'scan-card__tag' },
        tagBadge(target.tag),
        el('span', { className: 'soft', text: TAG_INFO[target.tag].meaning }),
      ),
      el('h2', { className: 'heading', text: target.title }),
      el('p', { className: 'story', text: target.story.join(' ') }),
    ),
    el(
      'div',
      { className: 'scan-card__compare' },
      el('p', { className: 'eyebrow', text: 'Closer to home' }),
      el('p', { className: 'story', text: target.compare }),
    ),
    el(
      'div',
      { className: 'scan-card__footer' },
      pebbles(options.found, options.total),
      el('p', { text: progressText(options) }),
      next,
    ),
  );
  sheet.addEventListener('click', close);

  const handle = app.ui.openMenu(sheet, {
    onEscape: close,
    onKey: (code) => {
      if (!CLOSE_KEYS.has(code)) return false;
      close();
      return true;
    },
  });
  return handle;
}
