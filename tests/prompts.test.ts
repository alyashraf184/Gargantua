import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/data/planets';
import { isAtStep } from '../src/logic/nearby';
import { LESSON, PromptPacer } from '../src/logic/promptPacer';
import { chooseHint, choosePrompt, type Practice, type Situation } from '../src/logic/prompts';
import { terrainFor } from './helpers';

const NOTHING_YET: Practice = {
  walked: false,
  jumped: false,
  usedReality: false,
  usedPulse: false,
  usedJetpack: false,
  rodeGust: false,
  rodeRisingAir: false,
  dived: false,
  leaped: false,
  glided: false,
  steppedIntoDream: false,
  tookShard: false,
  tookItem: false,
  scanned: false,
  hadTea: false,
  floated: false,
};
const KNOWS_ALL: Practice = {
  walked: true,
  jumped: true,
  usedReality: true,
  usedPulse: true,
  usedJetpack: true,
  rodeGust: true,
  rodeRisingAir: true,
  dived: true,
  leaped: true,
  glided: true,
  steppedIntoDream: true,
  tookShard: true,
  tookItem: true,
  scanned: true,
  hadTea: true,
  floated: true,
};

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
    expect(keysFor({ totalScans: 1 }, practice)).toBeUndefined();
    expect(keysFor({ totalScans: 2 }, practice)).toEqual(['R']);
  });

  it('does not repeat the lessons to somebody who comes back later', () => {
    expect(keysFor({ totalScans: 9, isAtStep: true }, NOTHING_YET)).toBeUndefined();
  });

  it('always says how to scan and how to leave', () => {
    expect(keysFor({ totalScans: 9, nearby: 'new-target' }, KNOWS_ALL)).toEqual(['E']);
    expect(keysFor({ totalScans: 9, nearby: 'known-target' }, KNOWS_ALL)).toEqual(['E']);
  });

  it('talks about danger before anything else', () => {
    const words = (now: Partial<Situation>, practice = KNOWS_ALL): string | undefined =>
      choosePrompt(situation(now), practice)?.text;
    expect(words({ peril: 'flare', nearby: 'new-target' }, NOTHING_YET)).toContain('Hide');
    expect(words({ peril: 'hidden-from-flare', nearby: 'ship' })).toContain('Stay');
  });

  it('teaches the pulse first, and then Reality View as a way out', () => {
    const practice = { ...NOTHING_YET, walked: true };
    expect(keysFor({ peril: 'creature' }, practice)).toEqual(['F']);
    practice.usedPulse = true;
    expect(keysFor({ peril: 'creature' }, practice)).toEqual(['R']);
    expect(keysFor({ peril: 'creature' }, KNOWS_ALL)).toBeUndefined();
  });

  it('explains a guardian, and shouts when the moment for a pulse has come', () => {
    expect(keysFor({ peril: 'guardian' }, KNOWS_ALL)).toEqual([]);
    expect(choosePrompt(situation({ peril: 'guardian' }), KNOWS_ALL)?.text).toContain('Dodge');
    expect(keysFor({ peril: 'dizzy-guardian', nearby: 'new-target' }, KNOWS_ALL)).toEqual(['F']);
  });

  it('teaches the jetpack as soon as you have one', () => {
    const practice = { ...KNOWS_ALL, usedJetpack: false };
    expect(keysFor({ hasJetpack: false }, practice)).toBeUndefined();
    expect(keysFor({ hasJetpack: true }, practice)).toEqual(['Space']);
    expect(keysFor({ hasJetpack: true, nearby: 'new-target' }, practice)).toEqual(['E']);
    expect(keysFor({ hasJetpack: true }, KNOWS_ALL)).toBeUndefined();
  });

  it('teaches to ride a gust and rising air, and then keeps quiet', () => {
    const practice = { ...KNOWS_ALL, rodeGust: false, rodeRisingAir: false };
    expect(choosePrompt(situation({ gust: 'coming' }), practice)?.text).toContain('Get ready');
    expect(keysFor({ gust: 'here' }, practice)).toEqual(['Space']);
    expect(keysFor({ gust: 'here', nearby: 'new-target' }, practice)).toEqual(['E']);
    expect(keysFor({ isNearRisingAir: true }, practice)).toEqual(['Space']);
    practice.rodeGust = true;
    expect(keysFor({ gust: 'coming' }, practice)).toBeUndefined();
    expect(keysFor({ gust: 'here', isNearRisingAir: true }, practice)).toEqual(['Space']);
    practice.rodeRisingAir = true;
    expect(keysFor({ gust: 'here', isNearRisingAir: true }, practice)).toBeUndefined();
  });

  it('teaches to swim and to jump out of the water, and shouts when the air runs out', () => {
    const practice = { ...KNOWS_ALL, dived: false, leaped: false };
    const water = { canLeap: true, isAirLow: false };
    expect(keysFor({ water }, practice)).toEqual(['Space', 'S']);
    practice.dived = true;
    expect(keysFor({ water: { ...water, canLeap: false } }, practice)).toBeUndefined();
    expect(keysFor({ water }, practice)).toEqual(['Space']);
    practice.leaped = true;
    expect(keysFor({ water }, practice)).toBeUndefined();
    const lost = situation({ water: { ...water, isAirLow: true }, nearby: 'new-target', peril: 'creature' });
    expect(choosePrompt(lost, KNOWS_ALL)?.text).toContain('air in the bubbles');
  });

  it('never asks for a pulse in Reality View, where it does nothing', () => {
    expect(keysFor({ peril: 'dizzy-guardian' }, KNOWS_ALL)).toEqual(['F']);
    expect(keysFor({ peril: 'dizzy-guardian', isHonest: true }, KNOWS_ALL)).toEqual(['R']);
    const practice = { ...KNOWS_ALL, usedPulse: false };
    expect(keysFor({ peril: 'creature' }, practice)).toEqual(['F']);
    expect(keysFor({ peril: 'creature', isHonest: true }, practice)).toBeUndefined();
  });

  it('puts what you came for before any lesson, but not before danger', () => {
    const practice = { ...NOTHING_YET, walked: true };
    expect(keysFor({ peril: 'creature', nearby: 'new-target' }, practice)).toEqual(['E']);
    expect(keysFor({ peril: 'creature', nearby: 'machine', machineHint: 'Hold to repair' }, practice)).toEqual(['E']);
    expect(keysFor({ weather: 'heat', nearby: 'new-target' }, practice)).toEqual([]);
  });

  it('teaches nothing while somebody has to run', () => {
    const running = { isEscaping: true, totalScans: 3, hasJetpack: true };
    expect(keysFor({ ...running, nearby: 'new-target' }, NOTHING_YET)).toBeUndefined();
    expect(keysFor(running, { ...KNOWS_ALL, usedReality: false, usedJetpack: false })).toBeUndefined();
  });

  it('never lets anybody fall through an imagined stone', () => {
    const practice = { ...KNOWS_ALL, usedReality: false };
    expect(keysFor({ peril: 'creature' }, practice)).toEqual(['R']);
    expect(keysFor({ peril: 'creature', isOnDream: true }, practice)).toBeUndefined();
    expect(keysFor({ totalScans: 3, isOnDream: true }, practice)).toBeUndefined();
  });

  it('knows that nothing imagined helps in Reality View', () => {
    const lost = { water: { canLeap: false, isAirLow: true }, isHonest: true };
    expect(keysFor(lost, KNOWS_ALL)).toEqual(['R']);
    expect(keysFor({ isNearRisingAir: true, isHonest: true }, { ...KNOWS_ALL, rodeRisingAir: false })).toBeUndefined();
  });

  it('says what a machine needs', () => {
    const prompt = choosePrompt(situation({ nearby: 'machine', machineHint: 'Hold to repair' }), KNOWS_ALL);
    expect(prompt).toEqual({ keys: ['E'], text: 'Hold to repair' });
  });

  it('says what else helps with a thing to find, but only right next to it', () => {
    const errand = { keys: ['F'], text: 'Send a pulse to unfold it' };
    expect(choosePrompt(situation({ errand }), KNOWS_ALL)).toEqual(errand);
    // It is why you came, so messages wait for it. But danger still comes first.
    expect(chooseHint(situation({ errand }), KNOWS_ALL).kind).toBe('handy');
    expect(keysFor({ errand, weather: 'heat' }, KNOWS_ALL)).toEqual([]);
    expect(keysFor({ errand, nearby: 'machine', machineHint: 'Hold to repair' }, KNOWS_ALL)).toEqual(['E']);
  });

  it('points back to the ship when a planet is finished', () => {
    const prompt = choosePrompt(situation({ totalScans: 9, isPlanetComplete: true }), KNOWS_ALL);
    expect(prompt?.text).toContain('ship');
    const isBusy = situation({ totalScans: 9, isPlanetComplete: true, hasMission: true });
    expect(choosePrompt(isBusy, KNOWS_ALL)).toBeNull();
    expect(keysFor({ totalScans: 9, canFlyHome: true }, KNOWS_ALL)).toEqual(['Enter']);
  });

  it('lets a lesson go after a while, and stops after a few times', () => {
    const pacer = new PromptPacer();
    const lesson = { keys: ['R'], text: 'See what is real here', isLesson: true } as const;
    const prompt = { ...lesson, keys: [...lesson.keys] };
    const shownFor = (seconds: number): number => {
      let shown = 0;
      for (let i = 0; i < seconds * 10; i++) if (pacer.pace(prompt, 0.1)) shown += 0.1;
      return shown;
    };
    expect(shownFor(30)).toBeCloseTo(LESSON.showSeconds, 0);
    expect(shownFor(600)).toBeCloseTo(LESSON.showSeconds * (LESSON.times - 1), 0);
    expect(pacer.pace({ keys: ['E'], text: 'Hold to scan' }, 100)?.text).toBe('Hold to scan');
  });
});

describe('knowing when a jump is needed', () => {
  // In a sky without ground, there are no steps.
  for (const planet of PLANETS.filter(({ layout }) => !layout.sky)) {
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

describe('the importance of a hint', () => {
  it.each([
    [{ peril: 'flare', nearby: 'new-target' }, 'danger'],
    [{ nearby: 'new-target' }, 'handy'],
    // Otherwise the ship could not say hello next to itself.
    [{ nearby: 'ship' }, 'lesson'],
    [{}, 'lesson'],
  ] as const)('of %o is %s', (changes, kind) => {
    expect(chooseHint(situation(changes), NOTHING_YET).kind).toBe(kind);
  });
});
