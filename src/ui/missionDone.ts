import { MISSION_DONE } from '../config/tuning';
import type { Medal } from '../logic/adventure/medals';
import { clockText } from '../logic/format';
import type { Services } from '../services';
import '../styles/missionDone.css';
import { el } from './dom';
import { shardIcon } from './shardIcon';
import { medalRow } from './medals';
import { ReadingTimer } from './readingTimer';

export interface MissionResult {
  title: string;
  /** Something nice about how it went. */
  praise: string;
  /** Shards for the workshop. None if the mission was only played again. */
  reward: number;
  medals: ReadonlySet<Medal>;
  /** The medals that were won just now. */
  fresh: ReadonlySet<Medal>;
  /** The time to beat for a medal, in seconds. */
  swift: number;
  /** How long the mission took, if it was played in one go. */
  seconds?: number;
}

/**
 * The big moment at the end of a mission. The reward is counted one shard at a
 * time, because that is much nicer than getting it all at once.
 *
 * @param onShard called for every shard, to play its sound
 * @param onGone called when it has gone away by itself
 * @returns a function that takes it away at once
 */
export function showMissionDone(
  app: Services,
  { title, praise, reward, medals, fresh, swift, seconds }: MissionResult,
  onShard: () => void,
  onGone: () => void,
): () => void {
  const count = el('span', { text: '+0' });
  const box = el(
    'div',
    { className: 'mission-done', attributes: { role: 'status', 'aria-label': `Mission done: ${title}. ${reward} shards.` } },
    el('p', { className: 'eyebrow', text: 'Mission done' }),
    el('p', { className: 'mission-done__title', text: title }),
    el('p', { className: 'mission-done__praise', text: seconds === undefined ? praise : `${praise} ${clockText(Math.ceil(seconds))}` }),
    medalRow(medals, swift, fresh),
    reward > 0 && el('p', { className: 'mission-done__reward' }, shardIcon(), count, el('small', { text: 'shards for the workshop' })),
  );
  const remove = app.ui.attach(box);
  const timer = new ReadingTimer(app.ui);
  let counted = 0;
  let counting = 0;
  const waiting = window.setTimeout(() => {
    counting = window.setInterval(() => {
      if (app.ui.isMenuOpen) return;
      if (counted >= reward) return window.clearInterval(counting);
      counted++;
      count.textContent = `+${counted}`;
      onShard();
    }, MISSION_DONE.perShardMs);
  }, MISSION_DONE.countAfterMs);

  const hide = (): void => {
    window.clearTimeout(waiting);
    window.clearInterval(counting);
    timer.stop();
    remove();
  };
  timer.start(MISSION_DONE.showSeconds, () => {
    box.classList.add('mission-done--leaves');
    timer.start(0.5, () => {
      hide();
      onGone();
    });
  });
  return hide;
}
