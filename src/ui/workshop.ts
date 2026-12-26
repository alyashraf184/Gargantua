import { PLANETS } from '../data/planets';
import { upgradeById, UPGRADES, type Upgrade } from '../data/upgrades';
import { shardsLeft, stateOf, type UpgradeState } from '../logic/adventure/purse';
import type { Services } from '../services';
import '../styles/workshop.css';
import { button, el } from './dom';
import { scarfRow } from './scarfRow';
import { shardIcon } from './shardIcon';
import type { MenuHandle } from './uiLayer';
import { upgradeIcon } from './upgradeIcons';
import { windowSheet } from './window';

const WELCOME = 'Bring me crystal shards, and I build you something useful.';

/** What the ship says when something cannot be built yet. */
function reasonFor({ cost, after }: Upgrade, state: UpgradeState, left: number): string {
  if (state === 'waiting' && after) return `First comes this one: ${upgradeById(after).name}.`;
  const missing = cost - left;
  return `You need ${missing} more ${missing === 1 ? 'shard' : 'shards'}. Missions and flights have plenty.`;
}

/**
 * The workshop inside the ship. It turns crystal shards into upgrades.
 *
 * @param onBuilt called after something new was built
 * @param onClose called when the workshop is gone again
 */
export function openWorkshop(app: Services, onBuilt: () => void, onClose: () => void): MenuHandle {
  const { save, audio } = app;
  const close = (): void => {
    handle.close();
    audio.play('close');
    onClose();
  };
  const purse = el('p', { className: 'workshop__purse' });
  const words = el('p', { className: 'workshop__words', text: WELCOME, attributes: { role: 'status' } });
  const list = el('ul', { className: 'workshop__list' });
  const looks = el('div', {});
  const done = button('Done', close, 'button button--main');

  const build = (upgrade: Upgrade, state: UpgradeState, left: number): void => {
    if (state !== 'ready') {
      audio.play('too-tired');
      words.textContent = reasonFor(upgrade, state, left);
      return;
    }
    save.buildUpgrade(upgrade.id);
    audio.play('mission-step');
    words.textContent = `Done! ${upgrade.name}: built and tested.`;
    fill();
    // The button that was just pressed is gone, so the focus needs a new place.
    done.focus();
    onBuilt();
  };

  const row = (upgrade: Upgrade, left: number): HTMLElement => {
    const state = stateOf(upgrade, save.upgrades, left);
    const { id, name, text, cost } = upgrade;
    let action: HTMLElement;
    if (state === 'built') {
      action = el('p', { className: 'upgrade__built', text: 'Built ✓' });
    } else {
      action = button('', () => build(upgrade, state, left), 'button button--small upgrade__button');
      action.append(shardIcon(), String(cost));
      action.setAttribute('aria-label', `Build ${name} for ${cost} shards`);
      if (state !== 'ready') action.setAttribute('aria-disabled', 'true');
    }
    return el(
      'li',
      { className: `upgrade upgrade--${state}` },
      upgradeIcon(id),
      el(
        'div',
        { className: 'upgrade__words' },
        el('h3', { className: 'upgrade__name', text: name }),
        el('p', { className: 'upgrade__text', text }),
      ),
      action,
    );
  };

  function fill(): void {
    const left = shardsLeft(PLANETS, save);
    purse.replaceChildren(shardIcon(), `${left} ${left === 1 ? 'shard' : 'shards'}`);
    list.replaceChildren(...UPGRADES.map((upgrade) => row(upgrade, left)));
    looks.replaceChildren(
      scarfRow(app, left, (reply) => {
        words.textContent = reply;
        const pressed = document.activeElement?.getAttribute('data-scarf');
        fill();
        // The whole line is new, so the focus goes back to the same scarf.
        looks.querySelector<HTMLElement>(`[data-scarf="${pressed}"]`)?.focus();
        onBuilt();
      }),
    );
  }
  fill();

  const sheet = windowSheet(
    { label: 'Workshop', className: 'workshop' },
    el('header', { className: 'workshop__top' }, el('h2', { className: 'heading', text: 'Workshop' }), purse),
    list,
    looks,
    el('footer', { className: 'workshop__bottom' }, words, done),
  );
  const handle = app.ui.openMenu(sheet, { onEscape: close });
  audio.play('open');
  return handle;
}
