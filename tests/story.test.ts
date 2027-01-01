import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import { PLANETS } from '../src/data/planets';
import { ALL_NOTES, SONG, songSeconds } from '../src/data/song';
import { CAMPS } from '../src/data/camps';
import { FIRST_WORDS, insideTalk, MEETING, messageOf, MESSAGES, OPENING, QUEST } from '../src/data/story';
import { UPGRADES } from '../src/data/upgrades';
import { stepId } from '../src/logic/adventure/saved';
import { MET_LIMA_ID } from '../src/logic/save';
import { calmGoal, flightGoal, goBack, landingGoal, lightsOn, listen, mapGoal } from '../src/logic/goal';
import { BLINKS_AT, DARK_AT, glowAt, LIGHTS_AT, lightsAt, lineAt, OPENING_SECONDS, RUSH_FROM, RUSH_TO, TITLE_AT } from '../src/logic/opening';
import { lightPlace } from '../src/ui/limaLights';
import { beginsWord, BREATH, LETTERS, lineSeconds, secondsToNext, spokenAt, talkSeconds } from '../src/logic/talk';

const stops = [...PLANETS].sort((a, b) => a.visitOrder - b.visitOrder);
/** The names in a saved game after this many missions. */
const stepsAfter = (missions: number): Set<string> =>
  new Set(stops.slice(0, missions).flatMap(({ id }) => adventureOf(id)!.mission.steps.map((_, i) => stepId(id, i))));
const saveAfter = (missions: number, changes = {}) => ({
  scans: new Set<string>(),
  shards: new Set<string>(),
  upgrades: new Set<string>(),
  steps: stepsAfter(missions),
  endingSeen: false,
  endingOpen: false,
  ...changes,
});
const everythingBuilt = new Set(UPGRADES.map(({ id }) => id));

describe('what Lima left behind', () => {
  it('is one message for every planet, in the order of the trip', () => {
    expect(MESSAGES.map(({ planetId }) => planetId)).toEqual(stops.map(({ id }) => id));
    for (const { id } of PLANETS) expect(messageOf(id).planetId).toBe(id);
    expect(() => messageOf('earth')).toThrow();
  });

  it('always says where to fly next', () => {
    MESSAGES.slice(0, -1).forEach(({ said }, index) => {
      expect(said.join(' '), `message ${index + 1}`).toContain(stops[index + 1]!.name);
    });
  });

  it('is short, and never gives the end away', () => {
    const spoken = [...MESSAGES.flatMap(({ said, ship }) => [...said, ship ?? []].flat()), ...FIRST_WORDS, ...OPENING];
    for (const line of spoken) {
      expect(line, line).toMatch(/[.!?]$/);
      expect(line, line).not.toMatch(/ {2}|—/);
      expect(line.length, line).toBeLessThanOrEqual(92);
      expect(line, line).not.toMatch(/black hole|gargantua|time runs/i);
    }
  });

  it('is explained only when somebody meets her', () => {
    const words = MEETING.map(({ text }) => text).join(' ');
    expect(words).toMatch(/black hole/);
    expect(words).toMatch(/time runs slower/);
  });

  it('ends at her table, whatever you have found', () => {
    const things = CAMPS.map(({ keepsake }) => keepsake);
    for (let count = 0; count <= things.length; count++) {
      // From the last one on, so that the tea is there as early as possible, and from the first one on.
      for (const found of [things.slice(0, count), things.slice(things.length - count)]) {
        const talk = insideTalk(found);
        expect(talk.at(-1)).toMatchObject({ who: 'lima', then: 'sits-down' });
        expect(talk.filter(({ then }) => then === 'gives-back')).toHaveLength(Math.min(1, count));
        for (const { text } of [...MEETING, ...talk]) {
          expect(text.length, text).toBeLessThanOrEqual(92);
          expect(text, text).toMatch(/[.!?]$/);
          expect(text, text).not.toMatch(/undefined/);
        }
      }
    }
  });
});

describe('the goal', () => {
  it('names the next planet, from the first mission to the last', () => {
    stops.forEach(({ name }, done) => {
      const goal = mapGoal(PLANETS, saveAfter(done, { upgrades: everythingBuilt }), false);
      expect(goal).toEqual({ about: QUEST, text: `Fly to ${name}` });
    });
  });

  it('says what is missing before a planet that is still closed', () => {
    const closed = stops.findIndex(({ id }) => adventureOf(id)?.needs);
    const needs = adventureOf(stops[closed]!.id)!.needs!;
    const { cost, name } = UPGRADES.find(({ id }) => id === needs.upgrade)!;
    const poor = mapGoal(PLANETS, saveAfter(0, { steps: stepsAfter(closed), upgrades: everythingBuilt }), false);
    expect(poor.text).toBe(`Fly to ${stops[closed]!.name}`);
    const rich = mapGoal(PLANETS, saveAfter(closed), false);
    expect(rich.about).toBe(`To reach ${stops[closed]!.name}`);
    // Nine missions bring shards, so this depends on what they cost.
    if (rich.found) expect(rich.found.total).toBe(cost);
    else expect(rich.text.toLowerCase()).toContain(name.toLowerCase());
  });

  it('leads to her last signal at the end, and stays friendly after that', () => {
    expect(mapGoal(PLANETS, saveAfter(9), false).text).toBe('Fly to her last signal');
    expect(mapGoal(PLANETS, saveAfter(0, { endingOpen: true }), false).text).toBe('Fly to her last signal');
    const steps = new Set([...stepsAfter(9), MET_LIMA_ID]);
    expect(mapGoal(PLANETS, saveAfter(9, { steps, endingSeen: true, endingOpen: true }), false).about).toBe('You found Lima');
  });

  it('never says that somebody found her who saw the end before there was a story', () => {
    const old = { endingSeen: true, endingOpen: true };
    expect(mapGoal(PLANETS, saveAfter(9, old), false)).toEqual({ about: QUEST, text: 'Fly to Gargantua' });
    // With missions left, her messages come first.
    expect(mapGoal(PLANETS, saveAfter(2, old), false)).toEqual({ about: QUEST, text: `Fly to ${stops[2]!.name}` });
  });

  it('counts discoveries in calm mode, because there are no missions', () => {
    const [planet] = stops;
    const scans = new Set<string>();
    expect(calmGoal(planet!, { scans, steps: new Set() }).found).toEqual({ count: 0, total: planet!.targets.length });
    for (const { id } of planet!.targets) scans.add(id);
    expect(calmGoal(planet!, { scans, steps: new Set() })).toMatchObject(goBack(new Set()));
  });

  it('is there on the way, too', () => {
    const [planet] = stops;
    expect(flightGoal(planet!, new Set()).text).toBe(`Fly to ${planet!.name}`);
    expect(landingGoal(planet!, new Set()).text).toBe(`Land on ${planet!.name}`);
  });

  it('never asks anybody to find her who has found her already', () => {
    const [planet] = stops;
    const before = new Set<string>();
    const after = new Set([MET_LIMA_ID]);
    const goals = (steps: ReadonlySet<string>) => [
      flightGoal(planet!, steps),
      landingGoal(planet!, steps),
      goBack(steps),
      listen(steps),
      calmGoal(planet!, { scans: new Set(), steps }),
    ];
    for (const { about } of goals(before)) expect(about).toBe(QUEST);
    for (const { about } of goals(after)) expect(about).toBe('You found Lima');
  });
});

describe('the nine lights', () => {
  it('go on one by one, with every machine that works again', () => {
    for (let done = 0; done <= 9; done++) {
      const on = lightsOn(PLANETS, saveAfter(done), false);
      expect([...on]).toEqual(ALL_NOTES.slice(0, done));
    }
  });

  it('have one place each, and all of them are inside of the picture', () => {
    const places = ALL_NOTES.map((index) => lightPlace(index, 180));
    expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(ALL_NOTES.length);
    for (const { x, y } of places) {
      expect(Math.min(x, 180 - x, y, 148 - y)).toBeGreaterThan(10);
    }
  });

  it('have one note each, and the song gets longer with them', () => {
    expect(SONG).toHaveLength(MESSAGES.length);
    expect(songSeconds([])).toBe(0);
    expect(songSeconds([0])).toBeLessThan(songSeconds([0, 1]));
    expect(songSeconds(ALL_NOTES)).toBeLessThan(8);
  });
});

describe('the opening', () => {
  it('shows one line after the other, each long enough to be read', () => {
    const seen: string[] = [];
    const seconds = new Map<string, number>();
    for (let age = 0; age < OPENING_SECONDS; age += 0.05) {
      const line = lineAt(age);
      if (line === undefined) continue;
      if (seen.at(-1) !== line) seen.push(line);
      seconds.set(line, (seconds.get(line) ?? 0) + 0.05);
    }
    expect(seen).toEqual(OPENING);
    for (const [line, shown] of seconds) expect(shown).toBeCloseTo(lineSeconds(line), 0);
    expect(OPENING_SECONDS).toBeLessThan(38);
  });

  it('turns all lights on, all of them off, and the first one on again', () => {
    const counts: number[] = [];
    for (let age = 0; age < OPENING_SECONDS; age += 0.02) {
      const { size } = lightsAt(age);
      if (counts.at(-1) !== size) counts.push(size);
    }
    expect(counts).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1]);
    expect([...lightsAt(BLINKS_AT[0]!)]).toEqual([0]);
    expect(TITLE_AT).toBeGreaterThan(BLINKS_AT[1]!);
  });

  it('is really dark before the first light comes back', () => {
    expect(BLINKS_AT[0]! - DARK_AT).toBeGreaterThan(1.5);
    for (const index of ALL_NOTES) expect(glowAt(index, BLINKS_AT[0]! - 0.1), `light ${index}`).toBeLessThan(0.01);
  });

  it('lets the light blink once, and then stay on', () => {
    const [once, twice] = BLINKS_AT;
    expect(glowAt(0, once! + 0.15)).toBeGreaterThan(1);
    expect(glowAt(0, twice! - 0.05)).toBeLessThan(0.02);
    for (let age = twice! + 0.2; age < OPENING_SECONDS; age += 0.1) expect(glowAt(0, age)).toBeGreaterThanOrEqual(1);
  });

  it('says its name only when the camera stands still, and nobody talks', () => {
    expect(RUSH_FROM).toBeGreaterThan(BLINKS_AT[0]!);
    expect(RUSH_TO).toBeLessThan(TITLE_AT);
    expect(lineAt(TITLE_AT - 0.5)).toBeUndefined();
    expect(OPENING_SECONDS - TITLE_AT).toBeGreaterThan(5);
  });

  it('turns the lights on in the rhythm of her song', () => {
    const gaps = (times: readonly number[]): number[] => times.slice(1).map((at, i) => at - times[i]!);
    const [lights, notes] = [gaps(LIGHTS_AT), gaps(SONG.map(({ at }) => at))];
    for (const [i, gap] of lights.entries()) expect(gap / notes[i]!).toBeCloseTo(lights[0]! / notes[0]!, 5);
  });
});

describe('somebody who talks', () => {
  const lines = ['Hello? Is this thing on?', 'Oh good, it blinks.'];
  const second = lineSeconds(lines[0]!) + BREATH;

  it('says one line after the other, with a breath in between', () => {
    expect(spokenAt(lines, -0.1)).toBeUndefined();
    expect(spokenAt(lines, 0)).toEqual({ index: 0, line: lines[0], age: 0 });
    expect(spokenAt(lines, second - BREATH / 2)).toBeUndefined();
    expect(spokenAt(lines, second + 1)).toMatchObject({ index: 1, line: lines[1] });
    expect(spokenAt(lines, talkSeconds(lines))).toBeUndefined();
  });

  it('goes on when somebody is in a hurry: first to the end of the line, and then to the next one', () => {
    const jumps: number[] = [];
    for (let age = 0.2; age < talkSeconds(lines) - 0.001; ) {
      const seconds = secondsToNext(lines, age, false);
      expect(seconds).toBeGreaterThan(0.05);
      age += seconds;
      jumps.push(age);
    }
    expect(jumps).toHaveLength(4);
    expect(jumps[0]).toBeCloseTo(lines[0]!.length / LETTERS);
    expect(jumps[1]).toBeCloseTo(second);
    expect(jumps[2]).toBeCloseTo(second + lines[1]!.length / LETTERS);
    expect(jumps[3]).toBeCloseTo(talkSeconds(lines));
    expect(secondsToNext(lines, talkSeconds(lines), false)).toBe(0);
  });

  it('begins at once if somebody does not want to wait for the first word', () => {
    expect(secondsToNext(lines, -3, false)).toBe(3);
    // Computers are not exact with numbers like these. Nobody should have to press twice because of that.
    expect(secondsToNext(lines, -1e-9, false)).toBeGreaterThan(0.5);
  });

  it('needs only one press for each line if whole lines appear at once', () => {
    expect(secondsToNext(lines, 0, true)).toBeCloseTo(second);
    expect(secondsToNext(lines, second, true)).toBeCloseTo(talkSeconds(lines) - second);
  });

  it('makes one sound for every word, and the first one counts, too', () => {
    const line = 'Oh! A visitor. That was quick.';
    let words = 0;
    for (let letters = 0; letters < line.length; letters++) if (beginsWord(line, letters, letters + 1)) words++;
    expect(words).toBe(6);
    expect(beginsWord(line, 0, line.length)).toBe(true);
    expect(beginsWord(line, 5, 5)).toBe(false);
  });
});

it('gives everybody enough time to listen', () => {
  expect(talkSeconds([])).toBe(0);
  expect(talkSeconds(FIRST_WORDS)).toBeLessThan(25);
  // About 20 letters per second is fast reading. Nobody has to be that fast here.
  for (const line of [...FIRST_WORDS, ...OPENING]) expect(line.length / lineSeconds(line)).toBeLessThan(14);
});
