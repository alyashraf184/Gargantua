import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import { LESSONS, lessonId, type Lesson, type LessonId } from '../src/data/lessons';
import { PLANETS } from '../src/data/planets';
import { Teacher, wallAhead, type LessonScene } from '../src/logic/lessons';
import { choosePrompt, type Practice } from '../src/logic/prompts';
import { Wishling } from '../src/logic/adventure/wishling';
import { startAdventure } from './playground';

const ALL = Object.entries(LESSONS) as [LessonId, Lesson][];
const QUIET = 30;

/** Somebody who has never played before, on a real planet. */
function newcomer(planetId: string, options = {}) {
  const game = startAdventure(planetId, options);
  const known = new Set<LessonId>();
  const teacher = new Teacher((id) => known.has(id));
  const scene = (changes: Partial<LessonScene> = {}): LessonScene => ({
    walker: game.walker,
    terrain: game.terrain,
    run: game.run,
    isHonest: false,
    isSwimming: false,
    isFlying: false,
    weather: undefined,
    shimmers: false,
    hasBeenHurt: false,
    isTired: false,
    hasWokenStone: false,
    ...changes,
  });
  const ask = (changes: Partial<LessonScene> = {}, seconds = QUIET, mayDisturb = true): LessonId | undefined => {
    const lesson = teacher.next(seconds, scene(changes), mayDisturb);
    if (lesson) known.add(lesson.id);
    return lesson?.id;
  };
  return { ...game, ask, known };
}

describe('the texts of the lessons', () => {
  it.each(ALL)('%s is short and says what to do', (_id, { title, text }) => {
    expect(title.length).toBeLessThanOrEqual(34);
    expect(title).not.toMatch(/[.—]$/);
    expect(text.length).toBeLessThanOrEqual(104);
    expect(text).toMatch(/\.$/);
    expect(text).not.toMatch(/—| {2}/);
    expect(text.split(/(?<=[.!]) /).length).toBeLessThanOrEqual(3);
  });

  it('has one for every creature and for every way to find something', () => {
    for (const planet of PLANETS) {
      const { creatures, mission } = adventureOf(planet.id)!;
      for (const { kind } of creatures) expect(LESSONS).toHaveProperty(kind);
      for (const step of mission.steps) if (step.do === 'collect' && step.way) expect(LESSONS).toHaveProperty(step.way.is);
    }
  });

  it('is saved under a name that belongs to no planet', () => {
    for (const [id] of ALL) expect(PLANETS.some((planet) => lessonId(id).startsWith(planet.id))).toBe(false);
  });
});

describe('a dream wall', () => {
  it('is explained when you stand in front of it, and never again', () => {
    const { ask, put } = newcomer('trappist-1e');
    put(700);
    expect(ask()).toBeUndefined();
    put(360);
    expect(ask()).toBe('dream-wall');
    expect(ask()).toBeUndefined();
  });

  it('is explained on every planet that has one', () => {
    for (const { id } of PLANETS) {
      const { run, walker, terrain, put } = newcomer(id);
      for (const { x, width, foot } of run.adventure.phantomWalls) {
        put(x + width + 20, foot);
        const wall = wallAhead(run, walker, terrain);
        expect(wall, id).toMatchObject({ x, side: -1 });
      }
    }
  });

  it('has a hint that stays until you are through', () => {
    const practice = {} as Practice;
    const base = { totalScans: 3, nearby: undefined, isAtStep: false, canJumpHigher: true, isPlanetComplete: false };
    expect(choosePrompt({ ...base, wall: 'left' }, practice)).toMatchObject({ keys: ['R'] });
    expect(choosePrompt({ ...base, wall: 'left', isHonest: true }, practice)).toMatchObject({ keys: ['A'] });
    expect(choosePrompt({ ...base, wall: 'right', isHonest: true }, practice)).toMatchObject({ keys: ['D'] });
  });
});

describe('the teacher', () => {
  it('explains a wishling when it opens its eyes, and its seeds after the first pulse', () => {
    const { run, put, play, ask, terrain } = newcomer('trappist-1e');
    const wishling = run.creatures[0] as Wishling;
    put(wishling.x + 120);
    expect(ask()).toBeUndefined();
    play(0.2);
    expect(wishling.mood).toBe('waking');
    expect(ask()).toBe('wishling');
    wishling.stun(terrain, 4);
    play(0.2);
    expect(ask()).toBeUndefined();
    play(1);
    expect(ask()).toBe('seeds');
  });

  it('explains a flare before it burns', () => {
    const { run, play, ask } = newcomer('trappist-1e');
    play(run.adventure.flares!.first + 0.1);
    expect(run.flares!.stage).toBe('warning');
    expect(ask()).toBe('flare');
  });

  it('leaves time between two lessons, but danger does not have to wait for long', () => {
    const { ask, put } = newcomer('trappist-1e');
    put(360);
    expect(ask({ isTired: true })).toBe('energy');
    expect(ask({}, 1)).toBeUndefined();
    expect(ask({}, 9)).toBe('dream-wall');
  });

  it('does not disturb anybody who reads or jumps', () => {
    const { ask, put, walker } = newcomer('trappist-1e');
    put(360);
    expect(ask({}, QUIET, false)).toBeUndefined();
    walker.standingOn = null;
    expect(ask()).toBeUndefined();
    walker.standingOn = 'ground';
    expect(ask()).toBe('dream-wall');
  });

  it('only talks about the way out while you have to run', () => {
    const { ask, put, run } = newcomer('trappist-1e', { stepsDone: 4 });
    put(360);
    expect(run.isEscaping).toBe(true);
    expect(ask()).toBe('escape');
    expect(ask()).toBeUndefined();
  });

  it('explains on every planet how its own things want to be found', () => {
    for (const { id } of PLANETS) {
      const { mission } = adventureOf(id)!;
      const index = mission.steps.findIndex((step) => step.do === 'collect' && step.way);
      if (index === -1) continue;
      const step = mission.steps[index]!;
      const { ask, put, run } = newcomer(id, { stepsDone: index, changes: { creatures: [], phantomWalls: [], brittle: [], geysers: [], floes: [], updrafts: [] } });
      const found = new Set<LessonId | undefined>();
      const { x, y } = run.mission.placeOf(0);
      put(x - 60, y);
      for (let i = 0; i < 6; i++) found.add(ask());
      expect([...found], id).toContain(step.do === 'collect' && step.way?.is);
    }
  });
});
