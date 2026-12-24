import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/data/planets';
import { isAtStep } from '../src/logic/nearby';
import { choosePrompt, type Practice, type Situation } from '../src/logic/prompts';
import { terrainFor } from './helpers';

const NOTHING_YET: Practice = {
  walked: false,
  jumped: false,
  openedLogbook: false,
  usedReality: false,
};
const KNOWS_ALL: Practice = { walked: true, jumped: true, openedLogbook: true, usedReality: true };

function situation(changes: Partial<Situation> = {}): Situation {
  return {
    totalScans: 0,
    nearby: undefined,
    isAtStep: false,
    canJumpHigher: true,
    isPlanetComplete: false,
    ...changes,
  };
}
const keysFor = (now: Partial<Situation>, practice: Practice): string[] | undefined =>
  choosePrompt(situation(now), practice)?.keys;

describe('hints on the screen', () => {
  it('teaches one thing at a time, in the order a new player needs it', () => {
    const practice = { ...NOTHING_YET };
    expect(keysFor({}, practice)).toEqual(['A', 'D']);
    practice.walked = true;
    expect(keysFor({}, practice)).toBeUndefined();
    expect(keysFor({ nearby: 'new-target' }, practice)).toEqual(['E']);
    expect(keysFor({ isAtStep: true }, practice)).toEqual(['Space']);
    practice.jumped = true;
    expect(keysFor({ isAtStep: true }, practice)).toBeUndefined();
    expect(keysFor({ totalScans: 1 }, practice)).toEqual(['L']);
    practice.openedLogbook = true;
    expect(keysFor({ totalScans: 1 }, practice)).toBeUndefined();
    expect(keysFor({ totalScans: 2 }, practice)).toEqual(['R']);
  });

  it('does not repeat the lessons to somebody who comes back later', () => {
    expect(keysFor({ totalScans: 9, isAtStep: true }, NOTHING_YET)).toBeUndefined();
  });

  it('always says how to scan and how to leave', () => {
    expect(keysFor({ totalScans: 9, nearby: 'new-target' }, KNOWS_ALL)).toEqual(['E']);
    expect(keysFor({ totalScans: 9, nearby: 'known-target' }, KNOWS_ALL)).toEqual(['E']);
    expect(keysFor({ totalScans: 1, nearby: 'ship' }, { ...KNOWS_ALL, openedLogbook: false })).toEqual(['E']);
  });

  it('points back to the ship when a planet is finished', () => {
    const prompt = choosePrompt(situation({ totalScans: 9, isPlanetComplete: true }), KNOWS_ALL);
    expect(prompt?.text).toContain('ship');
  });
});

describe('knowing when a jump is needed', () => {
  for (const planet of PLANETS) {
    it(`${planet.name}: notices each wall from its low side only`, () => {
      const terrain = terrainFor(planet);
      const walls = terrain.cliffs.filter(({ top, bottom }) => bottom - top > 10);
      expect(walls.length).toBeGreaterThan(0);
      for (const { x, top, bottom, highSide } of walls) {
        const away = highSide === 'right' ? -60 : 60;
        expect(isAtStep(terrain, x + away, bottom)).toBe(true);
        // 400 px below or above is another place altogether.
        expect(isAtStep(terrain, x + away, top - 400)).toBe(false);
      }
    });
  }
});
