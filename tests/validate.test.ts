import { describe, expect, it } from 'vitest';
import { PLANETS, SOURCES, SYSTEMS } from '../src/data/planets';
import type { Planet, ScanTarget, Tag } from '../src/data/types';
import { findProblems } from '../src/logic/validate';

const [planet] = PLANETS;

function problemsWith(changes: Partial<Planet>): string[] {
  return findProblems({
    planets: [{ ...planet, ...changes }],
    systems: SYSTEMS,
    sources: SOURCES,
  });
}

function withFirstTarget(changes: Partial<ScanTarget>): Partial<Planet> {
  return { targets: [{ ...planet.targets[0], ...changes }, ...planet.targets.slice(1)] };
}

describe('planet data', () => {
  it('has no problems', () => {
    expect(findProblems({ planets: PLANETS, systems: SYSTEMS, sources: SOURCES })).toEqual([]);
  });
});

describe('the data checker notices', () => {
  it('a missing target', () => {
    expect(problemsWith({ targets: planet.targets.slice(1) }).join()).toContain('4 scan targets');
  });

  it('two targets with the same id', () => {
    const changes = withFirstTarget({ id: planet.targets[1].id });
    expect(problemsWith(changes).join()).toContain('share the id');
  });

  it('two planets with the same id', () => {
    const problems = findProblems({
      planets: [planet, planet],
      systems: SYSTEMS,
      sources: SOURCES,
    });
    expect(problems.join()).toContain('Two planets share the id');
  });

  it('a missing tag', () => {
    // Pretend someone got around TypeScript, for example with a data import.
    const changes = withFirstTarget({ tag: undefined as unknown as Tag });
    expect(problemsWith(changes).join()).toContain('no valid tag');
  });

  it('a fact without a source', () => {
    expect(problemsWith(withFirstTarget({ tag: 'measured', sources: [] })).join()).toContain(
      'needs a source',
    );
  });

  it('a source that does not exist', () => {
    expect(problemsWith(withFirstTarget({ sources: ['my-uncle'] })).join()).toContain(
      'unknown source',
    );
  });

  it('a star or a note with a source that does not exist', () => {
    expect(problemsWith({ noteSources: ['my-uncle'] }).join()).toContain('unknown source');
    const systems = SYSTEMS.map((system) => ({ ...system, planetsSource: 'my-uncle' }));
    const problems = findProblems({ planets: PLANETS, systems, sources: SOURCES });
    expect(problems.join()).toContain('TRAPPIST-1: unknown source');
  });

  it('a story that is too long or too short', () => {
    const sentence = 'The star shines at 2.5 times nothing.';
    const long = withFirstTarget({ story: [sentence, sentence, sentence, sentence] });
    expect(problemsWith(long).join()).toContain('has 4 sentences');
    expect(problemsWith(withFirstTarget({ story: [sentence] })).join()).toContain('has 1 sentences');
  });

  it('a target floating in the air', () => {
    expect(problemsWith(withFirstTarget({ y: 123 })).join()).toContain('floats in the air');
  });

  it('a star system that does not exist', () => {
    expect(problemsWith({ system: 'nowhere' }).join()).toContain('does not exist');
  });

  it('a hill that is too steep', () => {
    const layout = { ...planet.layout, corners: [[0, 0], [100, 500], [6400, 500]] as const };
    expect(problemsWith({ layout }).join()).toContain('too steep');
  });

  it('a ship on a slope', () => {
    const layout = { ...planet.layout, shipX: 3860 };
    expect(problemsWith({ layout }).join()).toContain('flat ground');
  });
});
