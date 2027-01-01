import type { Adventure } from '../../src/data/adventure';
import { adventureOf } from '../../src/data/adventures';
import { planetById } from '../../src/data/planets';
import type { AdventureRun } from '../../src/logic/adventure/adventureRun';
import type { Walker } from '../../src/logic/walker';
import { HeroBrain, type HeroKeys, type Play } from '../../tests/heroBrain';
import { Fingers, frames, isBusy } from './fingers';
import { fly } from './livePilot';

/**
 * This part runs inside the page, right next to the game. It asks the brain of
 * the robot what to do in every frame, and presses those keys.
 */

interface SurfaceParts {
  explorer: { walker: Walker; isSwimming: boolean; isFlying: boolean };
  kit: { stage: { isRealityOn: boolean } };
  quest?: { run: AdventureRun };
  app: { save: { scans: ReadonlySet<string> } };
}

export interface LiveReport {
  seconds: number;
  hits: number;
  /** Where the hits happened, and how long after the start. It helps to find unfair places. */
  hitsAt: { x: number; second: number; isSuitEmpty: boolean }[];
  downs: number;
  /** Everything the mission has counted at the end. */
  stepsDone: number;
}

const surface = (): SurfaceParts => window.gargantua.game.scene.getScene('Surface') as SurfaceParts;

function press(
  fingers: Fingers,
  { direction, jump, isHonest, pulse, holdsScan, swims }: HeroKeys,
  { isRealityOn, isInAir, isAfloat }: { isRealityOn: boolean; isInAir: boolean; isAfloat: boolean },
): void {
  fingers.hold('KeyA', direction === -1);
  fingers.hold('KeyD', direction === 1);
  fingers.hold('KeyE', holdsScan);
  if (jump) fingers.hold('Space', false);
  // In the air, holding the key makes the jump higher. Under water and with wings, it goes up.
  const staysDown = isAfloat ? swims === -1 : isInAir && fingers.isHolding('Space');
  fingers.hold('Space', jump || staysDown);
  fingers.hold('KeyS', isAfloat && swims === 1);
  if (pulse) fingers.tap('KeyF');
  if (isHonest !== isRealityOn) fingers.tap('KeyR');
}

/** @param isDone asked in every frame, also while a window is open */
async function play(plan: Play, isDone: () => boolean): Promise<LiveReport> {
  const { kit, quest, explorer } = surface();
  if (!quest) throw new Error('There is no adventure here. Is calm mode on?');
  const { run } = quest;
  const fingers = new Fingers();
  const start = performance.now();
  let { hearts } = run.vitals;
  const hitsAt: LiveReport['hitsAt'] = [];
  let downs = 0;
  let next = plan.next(0);
  for await (const seconds of frames()) {
    if (next.done || isDone()) break;
    if (run.vitals.hearts < hearts) {
      const second = Math.round((performance.now() - start) / 1000);
      hitsAt.push({ x: Math.round(explorer.walker.x), second, isSuitEmpty: run.comfort === 0 });
    }
    if (run.vitals.hearts === 0 && hearts > 0) downs++;
    ({ hearts } = run.vitals);
    if (isBusy()) {
      fingers.letGo();
      continue;
    }
    const { isRealityOn } = kit.stage;
    const { walker, isSwimming, isFlying } = explorer;
    press(fingers, next.value, { isRealityOn, isInAir: walker.standingOn === null, isAfloat: isSwimming || isFlying });
    next = plan.next(seconds);
  }
  fingers.letGo();
  return { seconds: (performance.now() - start) / 1000, hits: hitsAt.length, hitsAt, downs, stepsDone: run.mission.done };
}

function brainFor(planetId: string): HeroBrain {
  const { explorer, quest } = surface();
  const adventure: Adventure | undefined = adventureOf(planetId);
  if (!adventure || !quest) throw new Error(`There is no adventure on ${planetId}.`);
  return new HeroBrain(planetById(planetId), adventure, explorer.walker, quest.run);
}

/** After this long, something is really wrong. Counting tries would not be fair: a try can be over in a moment. */
const PATIENCE_MS = 120_000;

/** Tries again after every hit, until the discovery is saved. */
async function scan(planetId: string, targetId: string): Promise<void> {
  const target = planetById(planetId).targets.find(({ id }) => id === targetId);
  if (!target) throw new Error(`There is no target called ${targetId}.`);
  const brain = brainFor(planetId);
  const { scans } = surface().app.save;
  const isFound = (): boolean => scans.has(targetId);
  const start = performance.now();
  while (!isFound() && performance.now() - start < PATIENCE_MS) await play(brain.scan(target), isFound);
  if (!isFound()) throw new Error(`The robot could not scan ${targetId}.`);
}

const never = (): boolean => false;

const livePlayer = {
  fly,
  scan,
  finishMission: (planetId: string) => play(brainFor(planetId).finishMission(), never),
  goToShip: (planetId: string) => play(brainFor(planetId).goToShip(), never),
};

declare global {
  interface Window {
    /** What adventureRobot.ts and flightRobot.ts call from outside. */
    livePlayer?: typeof livePlayer;
  }
}
window.livePlayer = livePlayer;
