/** More than this at once is a wall of words. The ones next to you are the ones that matter. */
const MOST = 4;

interface Choosable {
  text: string;
  tag: string;
  /** Something more beautiful is going on, so this tag waits until it is over. */
  isHushed?: boolean;
}

/**
 * Which name tags are shown: the closest ones, and never the same words twice. If there
 * are two dream stones, one tag explains both of them.
 *
 * @param away how far away something is
 * @param isShown whether its tag is on the screen right now. A hushed one may stay to fade away
 */
export function chooseTags<T extends Choosable>(
  all: readonly T[],
  away: (label: T) => number,
  isShown: (label: T) => boolean,
): readonly T[] {
  const words = new Set<string>();
  const chosen = new Set<T>();
  const fromNearToFar = all.filter((it) => !it.isHushed).sort((a, b) => away(a) - away(b));
  for (const label of fromNearToFar) {
    if (chosen.size === MOST) break;
    const said = `${label.tag} ${label.text}`;
    if (words.has(said)) continue;
    words.add(said);
    chosen.add(label);
  }
  // In their old order. Otherwise, they would change places whenever you take a step.
  return all.filter((it) => chosen.has(it) || (it.isHushed && isShown(it)));
}
