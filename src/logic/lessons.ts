import { BODY } from '../config/adventureTuning';
import { LESSONS, type LessonId } from '../data/lessons';
import type { Stretch } from '../data/types';
import type { AdventureRun } from './adventure/adventureRun';
import type { Terrain } from './terrain';
import type { Walker } from './walker';

/**
 * Decides what should be explained right now. It only looks at what is really in front of you, so
 * nothing is explained before you need it, and nothing comes too late.
 */

/** Something to explain, and where it is in the world. Without a place, it is about you. */
export interface Explains {
  id: LessonId;
  at?: { x: number; y: number };
  /** How big it is, for the light around it. */
  radius?: number;
  /** It is about to hurt, so it does not wait for anything else. */
  isUrgent?: true;
  /** You cannot go on without it, so the break after the last lesson is short. */
  isInTheWay?: true;
}

export interface LessonScene {
  walker: Walker;
  terrain: Terrain;
  /** Undefined in calm mode. */
  run: AdventureRun | undefined;
  isHonest: boolean;
  isSwimming: boolean;
  isFlying: boolean;
  /** What the suit cannot take for very long here, if it has begun to suffer. */
  weather: 'heat' | 'cold' | 'air' | undefined;
  /** A golden path could be seen right here. */
  shimmers: boolean;
  /** Somebody has lost a heart on this planet. */
  hasBeenHurt: boolean;
  /** Somebody wanted to use a key, and there was no energy. */
  isTired: boolean;
  /** A stone has just begun to sing. */
  hasWokenStone: boolean;
}

/** How far ahead somebody notices a new thing. In pixels. */
const SEES = { far: 300, near: 150, high: 250 };
/** So close to a dream wall, you are about to run into it. */
const AT_WALL = 62;

const isBetween = (x: number, { from, to }: Stretch, room = 0): boolean => x > from - room && x < to + room;

/** All lessons that fit to this moment. The most important one comes first. */
function* fitting(scene: LessonScene): Generator<Explains> {
  const { walker, run, isHonest } = scene;
  const sees = (x: number, y: number, far = SEES.far): boolean =>
    Math.abs(x - walker.x) < far && Math.abs(y - (walker.y - BODY.height / 2)) < SEES.high;
  if (run) yield* dangers(run, sees);
  // Nobody can think about anything else while running.
  if (run?.isEscaping) return;

  if (scene.hasBeenHurt && run?.hunter === undefined) yield { id: 'hurt' };
  if (scene.isTired) yield { id: 'energy' };
  if (scene.weather) yield { id: scene.weather };
  if (scene.isSwimming) yield { id: 'swim' };
  if (scene.isFlying) yield { id: 'fly' };
  if (run) yield* ways(run, scene);
  if (scene.hasWokenStone) yield { id: 'stone' };
  if (run) yield* errands(run, sees);
  if (scene.shimmers && !isHonest) yield { id: 'light-path' };
  if (run?.gear.hasJetpack && walker.vx !== 0 && !scene.isSwimming && !scene.isFlying) yield { id: 'jetpack' };
}

type Sees = (x: number, y: number, far?: number) => boolean;

/** Whatever can hurt you. */
function* dangers(run: AdventureRun, sees: Sees): Generator<Explains> {
  if (run.isEscaping) yield { id: 'escape', isUrgent: true };
  const { flares, volcano, glass, guardian } = run;
  if (run.isEscaping) return;
  if (flares?.stage === 'warning') yield { id: 'flare', isUrgent: true };
  if (volcano?.stage === 'warning') yield { id: 'eruption', isUrgent: true };
  if (glass?.rhythm.stage === 'warning') yield { id: 'glass', isUrgent: true };
  if (guardian?.isAwake) yield { id: 'guardian', at: guardian, radius: 150, isUrgent: true };
  // In Reality View they are only lines, and nobody has to be afraid of them.
  if (run.isLooking) return;
  for (const creature of run.creatures) {
    const { kind, x, y } = creature;
    const isNoticed = kind !== 'wishling' || creature.mood !== 'rooted';
    const isHarmless = creature.mood === 'friend' || creature.stunnedFor > 0;
    if (isNoticed && !isHarmless && sees(x, y)) yield { id: kind, at: { x, y }, radius: 90, isUrgent: true };
    if (kind === 'wishling' && creature.mood === 'stunned' && creature.since > 0.9 && sees(x, y)) yield { id: 'seeds', at: { x, y: y - 60 }, radius: 130 };
  }
}

/** Whatever stands in the way, or could carry you. */
function* ways(run: AdventureRun, { walker, terrain, isHonest }: LessonScene): Generator<Explains> {
  const { adventure } = run;
  const isBeside = (x: number, far = SEES.near): boolean => Math.abs(x - walker.x) < far;
  const wall = wallAhead(run, walker, terrain);
  if (wall && !isHonest) yield { id: 'dream-wall', at: { x: wall.x + wall.width / 2, y: walker.y - 60 }, radius: 120, isInTheWay: true };
  const { standingOn } = walker;
  if (typeof standingOn === 'number' && run.isImagined(standingOn)) yield { id: 'dream-stone', at: { x: walker.x, y: walker.y }, radius: 110 };
  for (const { x, width, y } of adventure.brittle ?? []) {
    if (isBeside(x + width / 2) && Math.abs(y - walker.y) < 120) yield { id: 'thin-ground', at: { x: x + width / 2, y }, radius: width * 0.8 };
  }
  for (const { stage, plan } of run.geysers.vents) {
    if (stage === 'bubbling' && isBeside(plan.x)) yield { id: 'geyser', at: { x: plan.x, y: terrain.groundY(plan.x) }, radius: 90 };
  }
  for (const { x, plan } of run.floes.floes) {
    const at = { x: x + plan.width / 2, y: plan.y };
    if (isBeside(at.x, 220) && Math.abs(at.y - walker.y) < 140) yield { id: 'floe', at, radius: 110 };
  }
  if (run.winds.gustFor(walker.x, walker.y) === 'coming') yield { id: 'gust' };
  if (run.winds.isRisingNear(walker.x, walker.y) && !isHonest) yield { id: 'rising-air' };
}

/** How the things of the mission want to be found. */
function* errands({ mission }: AdventureRun, sees: Sees): Generator<Explains> {
  const { way } = mission;
  if (!way) return;
  // Something hidden cannot be seen, so the ears have to notice it.
  if (way.is === 'hidden') {
    const isHeard = mission.wanted.some(({ index }) => sees(mission.placeOf(index).x, mission.placeOf(index).y, way.heardFrom * 0.8));
    if (isHeard) yield { id: 'hidden' };
    return;
  }
  for (const { index } of mission.wanted) {
    const at = mission.placeOf(index);
    if (sees(at.x, at.y, SEES.far * 0.85)) yield { id: way.is, at: { x: at.x, y: at.y - 26 }, radius: 90 };
  }
}

/** The dream wall right in front of somebody, if there is one. */
export function wallAhead(run: AdventureRun, { x, y }: Walker, terrain: Terrain): { x: number; width: number; side: -1 | 1 } | undefined {
  for (const { x: left, width, height, foot } of run.adventure.phantomWalls) {
    const bottom = foot ?? Math.max(terrain.groundY(left), terrain.groundY(left + width));
    const isInside = isBetween(x, { from: left, to: left + width }, AT_WALL);
    if (!isInside || y > bottom + 30 || y - BODY.height < bottom - height) continue;
    return { x: left, width, side: x < left + width / 2 ? 1 : -1 };
  }
  return undefined;
}

/** In seconds: how long it is quiet after a lesson, so that they never come one after the other. */
const QUIET = { after: 5, beforeUrgent: 1.2, atStart: 2.5 };

/** Remembers what was explained already, and keeps enough time between two lessons. */
export class Teacher {
  private quiet: number = QUIET.atStart;

  /** @param isKnown says whether somebody has read this lesson before, maybe days ago */
  constructor(private readonly isKnown: (id: LessonId) => boolean) {}

  /** @returns the lesson that should be shown now, if there is one. */
  next(seconds: number, scene: LessonScene, mayDisturb: boolean): Explains | undefined {
    this.quiet = Math.max(0, this.quiet - seconds);
    for (const lesson of fitting(scene)) {
      if (this.isKnown(lesson.id) || !(lesson.id in LESSONS)) continue;
      // In the middle of a jump, nobody wants to read.
      const isSettled = scene.walker.standingOn !== null || scene.isSwimming || scene.isFlying || lesson.isUrgent;
      const isShortBreakOver = this.quiet <= QUIET.after - QUIET.beforeUrgent;
      const isBreakOver = lesson.isUrgent || lesson.isInTheWay ? isShortBreakOver : this.quiet === 0;
      const isQuiet = isBreakOver && (mayDisturb || lesson.isUrgent === true);
      if (!isQuiet || !isSettled) return undefined;
      this.quiet = QUIET.after;
      return lesson;
    }
    return undefined;
  }
}
