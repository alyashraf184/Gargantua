import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import { PLANETS } from '../src/data/planets';
import { bestTime, medalsOf, namesFor } from '../src/logic/adventure/medals';
import { isMissionDone, missionProgress, itemId, shardId, stepId } from '../src/logic/adventure/saved';
import { flightMedalId, flightShardId, SHARDS_PER_FLIGHT } from '../src/logic/flight/saved';
import { countStopsDone, isOpen, isTripOver, nextStop } from '../src/logic/trip';

const stops = [...PLANETS].sort((a, b) => a.visitOrder - b.visitOrder);
const missionOf = (id: string): string[] => adventureOf(id)!.mission.steps.map((_, index) => stepId(id, index));
const scansOf = (planets: typeof PLANETS): Set<string> =>
  new Set(planets.flatMap(({ targets }) => targets.map(({ id }) => id)));
const [first, second] = stops;
if (!first || !second) throw new Error('There have to be at least two planets.');

describe('the whole trip', () => {
  it('goes from mission to mission, and only in calm mode from discovery to discovery', () => {
    const afterMission = { scans: new Set<string>(), steps: new Set(missionOf(first.id)) };
    expect(nextStop(PLANETS, afterMission, false)).toBe(second);
    expect(nextStop(PLANETS, afterMission, true)).toBe(first);
    const afterScans = { scans: scansOf([first]), steps: new Set<string>() };
    expect(nextStop(PLANETS, afterScans, false)).toBe(first);
    expect(nextStop(PLANETS, afterScans, true)).toBe(second);
    expect(countStopsDone(PLANETS, afterMission, false)).toBe(1);
  });

  it('points to the discoveries that are left after the last mission', () => {
    const steps = new Set(stops.flatMap(({ id }) => missionOf(id)));
    expect(nextStop(PLANETS, { scans: scansOf([first]), steps }, false)).toBe(second);
    expect(nextStop(PLANETS, { scans: scansOf(PLANETS), steps }, false)).toBeUndefined();
  });

  it('opens one planet after the other, in the order of the story', () => {
    const none = new Set<string>();
    const openAfter = (missions: number): string[] => {
      const steps = new Set(stops.slice(0, missions).flatMap(({ id }) => missionOf(id)));
      return stops.filter((it) => isOpen(PLANETS, it, { scans: none, steps }, false)).map(({ id }) => id);
    };
    for (let missions = 0; missions <= stops.length; missions++) {
      expect(openAfter(missions)).toEqual(stops.slice(0, missions + 1).map(({ id }) => id));
    }
    // Discoveries alone do not open anything, except in calm mode.
    const calm = { scans: scansOf([first]), steps: none };
    expect(isOpen(PLANETS, second, calm, false)).toBe(false);
    expect(isOpen(PLANETS, second, calm, true)).toBe(true);
  });

  it('never closes a planet where somebody has been already', () => {
    const last = stops.at(-1)!;
    const none = new Set<string>();
    expect(isOpen(PLANETS, last, { scans: new Set([last.targets[0]!.id]), steps: none }, false)).toBe(true);
    expect(isOpen(PLANETS, last, { scans: none, steps: new Set([missionOf(last.id)[0]!]) }, false)).toBe(true);
    // A name that only begins in the same way is another planet.
    expect(isOpen(PLANETS, second, { scans: none, steps: new Set(missionOf(first.id).slice(0, 2)) }, false)).toBe(false);
  });

  it('is over after all missions, or after all discoveries', () => {
    const none = new Set<string>();
    const steps = new Set(stops.flatMap(({ id }) => missionOf(id)));
    expect(isTripOver(PLANETS, { scans: none, steps: none })).toBe(false);
    expect(isTripOver(PLANETS, { scans: none, steps })).toBe(true);
    expect(isTripOver(PLANETS, { scans: scansOf(PLANETS), steps: none })).toBe(true);
    steps.delete(missionOf(first.id)[0]!);
    expect(isTripOver(PLANETS, { scans: none, steps })).toBe(false);
  });
});

describe('medals', () => {
  const adventure = adventureOf(first.id)!;
  const { swift } = adventure.mission;

  it('are won by playing well, and never lost again', () => {
    const steps = new Set(namesFor(first, adventure, { hits: 0, seconds: swift + 20 }));
    expect([...medalsOf(first, adventure, { steps, shards: new Set() })]).toEqual(['unhurt']);
    for (const name of namesFor(first, adventure, { hits: 3, seconds: swift })) steps.add(name);
    expect([...medalsOf(first, adventure, { steps, shards: new Set() })]).toEqual(['unhurt', 'swift']);
    expect(medalsOf(second, adventureOf(second.id)!, { steps, shards: new Set() }).size).toBe(0);
  });

  it('remember the best time', () => {
    expect(bestTime(first, new Set())).toBeUndefined();
    const steps = new Set([200, 151.2, 180].flatMap((seconds) => namesFor(first, adventure, { hits: 1, seconds })));
    expect(bestTime(first, steps)).toBe(152);
    expect(bestTime(second, steps)).toBeUndefined();
    expect(namesFor(first, adventure, { hits: 1, seconds: 900 }, steps)).toEqual([]);
    expect(bestTime(first, new Set([`${first.id}/time-oops`]))).toBeUndefined();
  });

  it('give one for every last shard, on the way and on the planet', () => {
    const shards = new Set([
      ...adventure.shards.map((_, index) => shardId(first.id, index)),
      ...Array.from({ length: SHARDS_PER_FLIGHT }, (_, index) => flightShardId(first.id, index)),
    ]);
    expect([...medalsOf(first, adventure, { steps: new Set(), shards })]).toEqual(['crystals']);
    const steps = new Set([flightMedalId(first.id)]);
    expect([...medalsOf(first, adventure, { steps, shards: new Set() })]).toEqual(['flight']);
    shards.delete(flightShardId(first.id, 0));
    expect(medalsOf(first, adventure, { steps: new Set(), shards }).size).toBe(0);
  });

  it('do not disturb the steps of a mission', () => {
    const steps = new Set(namesFor(first, adventure, { hits: 0, seconds: 1 }));
    expect(isMissionDone(first, adventure, steps)).toBe(false);
    expect(missionProgress(first, adventure, steps)).toEqual({ stepsDone: 0, items: [] });
  });
});

describe('a mission that was played in two tabs', () => {
  it('goes on if both tabs together have found everything', () => {
    const { id } = second;
    const adventure = adventureOf(id)!;
    const index = adventure.mission.steps.findIndex((step) => step.do === 'collect');
    const step = adventure.mission.steps[index];
    if (step?.do !== 'collect') throw new Error('This mission needs something to collect.');
    const saved = new Set(missionOf(id).slice(0, index));
    step.spots.forEach((_, item) => saved.add(itemId(id, index, item)));
    expect(missionProgress(second, adventure, saved).stepsDone).toBe(index + 1);
  });
});
