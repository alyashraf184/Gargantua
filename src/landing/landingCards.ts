import { AUTOPILOT_OFFER, BUMPS } from '../data/landingMessages';
import type { LandingFault } from '../logic/lander';
import '../styles/landingCards.css';
import { button, el } from '../ui/dom';
import type { MenuHandle, UiLayer } from '../ui/uiLayer';

export interface BumpCard {
  fault: LandingFault;
  /** Which joke of the list to tell. Counting up avoids telling one twice. */
  jokeNumber: number;
  offerAutopilot: boolean;
  onRetry: () => void;
  onAutopilot: () => void;
  onEscape: () => void;
}

/** A joke, what went wrong, one tip, and straight back into the air. */
export function openBumpCard(ui: UiLayer, card: BumpCard): MenuHandle {
  const { jokes, problem, tip } = BUMPS[card.fault];
  const closeThen = (next: () => void) => (): void => {
    menu.close();
    next();
  };
  const retry = closeThen(card.onRetry);
  const menu = ui.openMenu(
    el(
      'section',
      { className: 'panel bump-card', attributes: { role: 'dialog', 'aria-label': 'Bumpy landing' } },
      el('h2', { className: 'heading', text: jokes[card.jokeNumber % jokes.length] ?? '' }),
      el('p', { className: 'bump-card__reason' }, el('strong', { text: problem }), ` ${tip}`),
      card.offerAutopilot && el('p', { className: 'soft', text: AUTOPILOT_OFFER }),
      el(
        'div',
        { className: 'bump-card__buttons' },
        button('Try again', retry, 'button button--main'),
        card.offerAutopilot && button('Let the autopilot land', closeThen(card.onAutopilot)),
      ),
    ),
    {
      onEscape: card.onEscape,
      // The engine keys also start the next try, because the fingers are already there.
      onKey: (code) => {
        if (code !== 'KeyW' && code !== 'ArrowUp') return false;
        retry();
        return true;
      },
    },
  );
  return menu;
}

/** While the autopilot flies, any normal key takes a shortcut. */
export function openSkipHint(ui: UiLayer, onSkip: () => void, onEscape: () => void): MenuHandle {
  return ui.openMenu(
    el(
      'p',
      { className: 'landing-prompt landing-prompt--shown', attributes: { role: 'status' } },
      'The autopilot is landing.',
      el('kbd', { text: 'Any key' }),
      'to skip ahead',
    ),
    { onEscape, onKey: onAnyKey(onSkip) },
  );
}

export function openDownBanner(
  ui: UiLayer,
  planetName: string,
  praise: string,
  onContinue: () => void,
): MenuHandle {
  return ui.openMenu(
    el(
      'section',
      { className: 'down-banner', attributes: { role: 'status' } },
      el('p', { className: 'down-banner__planet', text: planetName }),
      el('p', { className: 'down-banner__title', text: 'You are down.' }),
      el('p', { className: 'story', text: praise }),
    ),
    { onEscape: onContinue, onKey: onAnyKey(onContinue) },
  );
}

/** Letters, numbers, arrows, Space and Enter. Leaves keys like F5 to the browser. */
function onAnyKey(action: () => void): (code: string) => boolean {
  return (code) => {
    if (!/^(Key|Digit|Numpad|Arrow|Space|Enter)/.test(code)) return false;
    action();
    return true;
  };
}
