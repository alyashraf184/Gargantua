import { describe, expect, it } from 'vitest';
import type { Adventure, GuardianPlan, MissionStep } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { planetById, SOURCES } from '../src/data/planets';
import { findAdventureProblems } from '../src/logic/adventure/check';

/** The finder of mistakes has to find mistakes, so here are some for it. */
const planet = planetById('trappist-1h');
const good = adventureOf(planet.id)!;
const guardian = good.guardian!;
const problemsWith = (changes: Partial<Adventure>): string[] =>
  findAdventureProblems(planet, { ...good, ...changes }, SOURCES);

const withGuardian = (changes: Partial<GuardianPlan>): Partial<Adventure> => ({ guardian: { ...guardian, ...changes } });
const withSteps = (steps: MissionStep[]): Partial<Adventure> => ({
  mission: { ...good.mission, steps },
  guardian: undefined,
});
const machine = { do: 'use', look: 'telescope', at: { x: 3000 }, seconds: 1, hint: 'Hold', text: 'Use it' } as const;
const escape = { do: 'reach', place: 'Ship', x: 640, within: 30, text: 'Run' } as const;

const wishlingAt = (x: number) => ({ kind: 'wishling', roams: { from: x - 200, to: x + 200 }, sleeps: x }) as const;

const MISTAKES: [string, Partial<Adventure>, string][] = [
  ['a shard in the air', { shards: [{ x: 1000, y: 500 }] }, 'shard 1 floats in the air.'],
  ['a shard outside', { shards: [{ x: 9000 }] }, 'shard 1 is outside the world.'],
  ['a low moth', { creatures: [{ kind: 'moth', x: 2600, y: 960 }] }, 'the moth at x = 2600 is too low.'],
  ['a leaper without a pool', { creatures: [{ kind: 'leaper', pool: 0 }] }, 'a leaper lives in pool 0'],
  ['a skater above a cliff', { creatures: [{ kind: 'skater', roams: { from: 4700, to: 5000 } }] }, 'through a cliff'],
  ['a skater at the ship', { creatures: [{ kind: 'skater', roams: { from: 700, to: 900 } }] }, 'too close to the ship'],
  ['a skater at a stone', { creatures: [{ kind: 'skater', roams: { from: 2100, to: 2350 } }] }, 'the stone at x = 2260'],
  ['a wishling in front of a machine', { ...withSteps([machine]), creatures: [{ kind: 'wishling', roams: { from: 2800, to: 3200 } }] }, 'sleeps in front of a machine'],
  ['a wishling in front of a discovery', { creatures: [wishlingAt(planet.targets[0].x)] }, 'sleeps in front of a discovery'],
  ['a wishling away from home', { creatures: [{ kind: 'wishling', roams: { from: 2800, to: 3200 }, sleeps: 3300 }] }, 'outside of its own place'],
  ['a guardian without room', withGuardian({ arena: { from: 2400, to: 2800 } }), 'needs more room'],
  ['a guardian outside', withGuardian({ home: 3500 }), 'sleeps outside its place'],
  ['a lazy guardian', withGuardian({ rounds: [['slam'], []] }), 'a round without moves'],
  ['a guardian nobody calms', { mission: { ...good.mission, steps: [machine] } }, 'belong together'],
  ['a step without a guardian', { guardian: undefined }, 'belong together'],
  ['no steps', withSteps([]), 'has no steps'],
  ['an escape from nowhere', withSteps([escape]), 'does not begin at a machine'],
  ['a short escape', withSteps([machine, { ...escape, x: 3200 }]), 'much too short'],
  ['a wet goal', withSteps([machine, { ...escape, flood: { from: 1300, to: 900, seconds: 9 } }]), 'would cover the goal'],
  ['a falling flood', withSteps([machine, { ...escape, flood: { from: 1000, to: 1300, seconds: 9 } }]), 'does not rise'],
  ['a claim without a source', { dangers: [{ name: 'Rain', tag: 'measured', text: 'It rains.', sources: [] }] }, 'needs a source'],
  ['an unknown source', { dangers: [{ name: 'Rain', tag: 'imagined', text: 'It rains.', sources: ['nobody'] }] }, 'unknown source'],
];

describe('the finder of mistakes in adventures', () => {
  it('has nothing to say about the real ones', () => {
    expect(problemsWith({})).toEqual([]);
  });

  it.each(MISTAKES)('finds %s', (_name, changes, words) => {
    expect(problemsWith(changes).join('\n')).toContain(words);
  });

  it('finds a guardian that would have to climb', () => {
    const hill = withGuardian({ arena: { from: 700, to: 1400 }, home: 1000 });
    expect(problemsWith(hill).join('\n')).toContain('is not flat');
  });
});
