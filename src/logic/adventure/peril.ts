import type { Peril } from '../prompts';
import type { AdventureRun } from './adventureRun';
import type { Creature } from './creature';

/** What a creature does while it is after you. */
const HUNTING: ReadonlySet<string> = new Set([
  'digging',
  'warning',
  'leaping',
  'aiming',
  'diving',
  'sliding',
  'curling',
  'rolling',
  'lunging',
]);
/** Something big is going on, and nothing protects you. */
const OUTSIDE: ReadonlySet<Peril | undefined> = new Set(['flare', 'eruption', 'glass'] as const);
/** A creature this close is worth a hint, and worth other music. */
const CLOSE = 260;
const NEAR = 480;
const HIGH = 380;

export const isHunting = ({ mood }: Creature): boolean => HUNTING.has(mood);

/** Something far above or below cannot reach you, so it does not count. */
const isHuntingWithin = ({ creatures }: AdventureRun, x: number, y: number, distance: number): boolean =>
  creatures.some((it) => isHunting(it) && Math.abs(it.x - x) < distance && Math.abs(it.y - y) < HIGH);

/** Is the guardian awake, and are you in its place? */
const isAtGuardian = ({ guardian }: AdventureRun, x: number): boolean =>
  guardian !== undefined && guardian.isAwake && guardian.isNear(x, CLOSE);

/** What the player should think about first. */
export function perilAt(run: AdventureRun, x: number, y: number): Peril | undefined {
  const { guardian } = run;
  if (run.isFlaring) {
    if (!run.isCovered(x, y)) return 'flare';
    // In an escape, nobody should stay where they are.
    if (!run.isEscaping) return 'hidden-from-flare';
  }
  if (run.isErupting) return run.isBelowSomething(x, y) ? 'hidden-from-eruption' : 'eruption';
  if (run.isHailing) return run.glass?.covers(x, y) ? 'hidden-from-glass' : 'glass';
  if (guardian && isAtGuardian(run, x)) {
    if (guardian.mood === 'dizzy') return 'dizzy-guardian';
    // Whoever has done it once knows how it works.
    return guardian.calmed === 0 ? 'guardian' : undefined;
  }
  return isHuntingWithin(run, x, y, CLOSE) ? 'creature' : undefined;
}

/** True while the music should sound like danger. */
export const isInDanger = (run: AdventureRun, x: number, y: number): boolean =>
  run.isEscaping || OUTSIDE.has(perilAt(run, x, y)) || isAtGuardian(run, x) || isHuntingWithin(run, x, y, NEAR);
