import { AUTOPILOT_OFFER, PERFECT_FLIGHT } from '../data/flightMessages';
import '../styles/landingCards.css';
import { onAnyKey } from '../ui/anyKey';
import { button, el } from '../ui/dom';
import { shardIcon } from '../ui/shardIcon';
import type { MenuHandle, UiLayer } from '../ui/uiLayer';

export interface CrashCard {
  joke: string;
  /** Where it goes on. */
  news: string;
  onRetry: () => void;
  onAutopilot: () => void;
  onEscape: () => void;
}

/** Somebody who is still steering must not miss the card. */
const SETTLE_MS = 650;

/** After a few crashes: a joke, and somebody who offers help. */
export function openCrashCard(ui: UiLayer, card: CrashCard): MenuHandle {
  const closeThen = (next: () => void) => (): void => {
    menu.close();
    next();
  };
  const retry = closeThen(card.onRetry);
  const menu = ui.openMenu(
    el(
      'section',
      { className: 'panel bump-card', attributes: { role: 'dialog', 'aria-label': 'The hull gave up' } },
      el('h2', { className: 'heading', text: card.joke }),
      el('p', { className: 'bump-card__reason', text: card.news }),
      el('p', { className: 'soft', text: AUTOPILOT_OFFER }),
      el(
        'div',
        { className: 'bump-card__buttons' },
        button('Try again', retry, 'button button--main'),
        button('Let the autopilot fly', closeThen(card.onAutopilot)),
      ),
    ),
    { settleMs: SETTLE_MS, onEscape: card.onEscape },
  );
  return menu;
}

export interface ArrivalWords {
  planetName: string;
  praise: string;
  /** What the ship says about the view. */
  words: string;
  found: number;
  total: number;
  /** Not a single hit, and every shard. */
  hasMedal: boolean;
}

/** The planet is right ahead. Any key goes on to the landing. */
export function openArrival(
  ui: UiLayer,
  { planetName, praise, words, found, total, hasMedal }: ArrivalWords,
  onContinue: () => void,
): MenuHandle {
  return ui.openMenu(
    el(
      'section',
      { className: 'arrival', attributes: { role: 'status' }, onClick: onContinue },
      el('p', { className: 'arrival__planet', text: planetName }),
      el('p', { className: 'arrival__title', text: praise }),
      el('p', { className: 'story', text: words }),
      el('p', { className: 'arrival__shards' }, shardIcon(), `${found} of ${total} shards from this flight`),
      hasMedal && el('p', { className: 'arrival__medal', text: PERFECT_FLIGHT }),
      el('p', { className: 'arrival__hint', text: 'Press any key to land' }),
    ),
    { onEscape: onContinue, onKey: onAnyKey(onContinue) },
  );
}
