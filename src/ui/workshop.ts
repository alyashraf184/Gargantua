import { PLANETS } from '../data/planets';
import { scarfOf } from '../data/scarves';
import { upgradeById, UPGRADES, type Upgrade } from '../data/upgrades';
import { shardsLeft, stateOf, type UpgradeState } from '../logic/adventure/purse';
import type { Services } from '../services';
import '../styles/workshop.css';
import { button, el } from './dom';
import { flyShards } from './flyShards';
import { scarfRow } from './scarfRow';
import { shardIcon } from './shardIcon';
import type { MenuHandle } from './uiLayer';
import { upgradeIcon } from './upgradeIcons';
import { windowSheet } from './window';
import { WorkshopStage } from './workshopStage';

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
  const isStill = (): boolean => app.settings.values.reducedMotion;
  const worn = (): ReturnType<typeof scarfOf> => scarfOf(app.settings.values.scarf, save.upgrades);
  const stage = new WorkshopStage(worn(), isStill);
  /** What the purse says right now. It counts down, one shard after the other. */
  let shownShards = shardsLeft(PLANETS, save);

  const build = (upgrade: Upgrade, state: UpgradeState, left: number): void => {
    if (state !== 'ready') {
      audio.play('too-tired');
      words.textContent = reasonFor(upgrade, state, left);
      return;
    }
    save.buildUpgrade(upgrade.id);
    const pay = (): void => {
      audio.play('built');
      stage.show(upgrade.id);
      stage.celebrate();
      words.textContent = `Done! ${upgrade.name}: built and tested.`;
      fill();
      list.querySelector(`[data-upgrade="${upgrade.id}"]`)?.classList.add('upgrade--fresh');
      // The button that was just pressed is gone, so the focus needs a new place.
      done.focus();
      onBuilt();
    };
    const target = list.querySelector<HTMLElement>(`[data-upgrade="${upgrade.id}"] .upgrade__icon-box`);
    if (isStill() || !target) return pay();
    // The shards fly over first. In the meantime, nothing else can be bought, not with the keyboard either.
    setBusy(true);
    countTo(left - upgrade.cost);
    const ring = (share: number): void => audio.play('shard', { strength: share, nearness: 0.5 });
    void flyShards(purse, target, Math.min(9, upgrade.cost), ring).then(() => {
      setBusy(false);
      pay();
    });
  };

  /** "inert" switches a part of a page off, for the mouse and for the keys. */
  const setBusy = (isBusy: boolean): void => {
    list.inert = isBusy;
    looks.inert = isBusy;
  };

  /** The purse gets lighter while the shards fly. */
  const countTo = (goal: number): void => {
    const step = (): void => {
      if (shownShards <= goal) return;
      shownShards -= Math.max(1, Math.round((shownShards - goal) / 9));
      showPurse(Math.max(goal, shownShards));
      window.setTimeout(step, 45);
    };
    step();
  };
  const showPurse = (count: number): void => {
    purse.replaceChildren(shardIcon(), `${count} ${count === 1 ? 'shard' : 'shards'}`);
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
    const it = el(
      'li',
      { className: `upgrade upgrade--${state}` },
      el('div', { className: 'upgrade__icon-box' }, upgradeIcon(id)),
      el(
        'div',
        { className: 'upgrade__words' },
        el('h3', { className: 'upgrade__name', text: name }),
        el('p', { className: 'upgrade__text', text }),
      ),
      action,
    );
    it.dataset['upgrade'] = id;
    // Pointing at something is enough to see what it does.
    it.addEventListener('pointerenter', () => stage.show(id));
    it.addEventListener('pointerleave', () => stage.show(undefined));
    it.addEventListener('focusin', () => stage.show(id));
    it.addEventListener('focusout', () => stage.show(undefined));
    return it;
  };

  function fill(): void {
    const left = shardsLeft(PLANETS, save);
    shownShards = left;
    showPurse(left);
    list.replaceChildren(...UPGRADES.map((upgrade) => row(upgrade, left)));
    looks.replaceChildren(
      scarfRow(
        app,
        left,
        (reply, isNew) => {
          words.textContent = reply;
          const pressed = document.activeElement?.getAttribute('data-scarf');
          fill();
          stage.wear(worn());
          if (isNew) stage.celebrate();
          // The whole line is new, so the focus goes back to the same scarf.
          looks.querySelector<HTMLElement>(`[data-scarf="${pressed}"]`)?.focus();
          onBuilt();
        },
        (scarf) => stage.wear(scarf),
      ),
    );
  }
  fill();

  const sheet = windowSheet(
    { label: 'Workshop', className: 'workshop' },
    stage.element,
    el(
      'div',
      { className: 'workshop__side' },
      el('header', { className: 'workshop__top' }, el('h2', { className: 'heading', text: 'Workshop' }), purse),
      list,
      looks,
      el('footer', { className: 'workshop__bottom' }, words, done),
    ),
  );
  const handle = app.ui.openMenu(sheet, { onEscape: close, onGone: () => stage.destroy() });
  audio.play('open');
  return handle;
}
