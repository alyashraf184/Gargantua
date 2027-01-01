import { SCARVES, scarfOf, type Scarf } from '../data/scarves';
import type { Services } from '../services';
import { button, el } from './dom';
import { shardIcon } from './shardIcon';
import { picture, svg } from './svg';

function scarfPicture({ color, tip }: Scarf): SVGSVGElement {
  const line = { fill: 'none', 'stroke-linecap': 'round', 'stroke-width': 9 };
  return picture(
    '0 0 48 28',
    'scarf__picture',
    svg('path', { ...line, d: 'M40 9C33 5 28 14 21 12', stroke: color }),
    svg('path', { ...line, d: 'M21 12C15 10 13 19 7 17', stroke: tip }),
  );
}

/**
 * All scarves in one line. The first press buys one, and the next one puts it on.
 *
 * @param left shards in the purse
 * @param onChange called with what the ship says about it, and whether a scarf was bought
 * @param onTry called with the scarf that somebody only looks at, or with the worn one again
 */
export function scarfRow(
  { save, settings, audio }: Services,
  left: number,
  onChange: (words: string, isNew: boolean) => void,
  onTry: (scarf: Scarf) => void,
): HTMLElement {
  const worn = scarfOf(settings.values.scarf, save.upgrades);
  const choose = (scarf: Scarf): void => {
    const isOwned = scarf.cost === 0 || save.upgrades.has(scarf.id);
    if (!isOwned && scarf.cost > left) {
      audio.play('too-tired');
      onChange(`You need ${scarf.cost - left} more for this scarf. It is only for looks, so take your time.`, false);
      return;
    }
    if (!isOwned) save.buildUpgrade(scarf.id);
    settings.change({ scarf: scarf.id });
    audio.play(isOwned ? 'click' : 'built');
    onChange(isOwned ? 'Suits you!' : `Freshly knitted: ${scarf.name}. It suits you!`, !isOwned);
  };

  return el(
    'div',
    { className: 'scarves', attributes: { role: 'group', 'aria-label': 'Scarves' } },
    el('p', { className: 'eyebrow', text: 'Scarf' }),
    ...SCARVES.map((scarf) => {
      const isOwned = scarf.cost === 0 || save.upgrades.has(scarf.id);
      const isWorn = scarf === worn;
      const it = button('', () => choose(scarf), 'button button--small scarf');
      it.append(scarfPicture(scarf), scarf.name);
      if (!isOwned) it.append(shardIcon(), String(scarf.cost));
      if (isWorn) it.append(' ✓');
      for (const sign of ['pointerenter', 'focus']) it.addEventListener(sign, () => onTry(scarf));
      for (const sign of ['pointerleave', 'blur']) it.addEventListener(sign, () => onTry(worn));
      it.dataset['scarf'] = scarf.id;
      it.setAttribute('aria-pressed', String(isWorn));
      if (!isOwned && scarf.cost > left) it.setAttribute('aria-disabled', 'true');
      return it;
    }),
  );
}
