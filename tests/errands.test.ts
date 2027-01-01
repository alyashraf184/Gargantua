import { describe, expect, it } from 'vitest';
import { MISSION } from '../src/config/adventureTuning';
import type { ItemWay, Mission } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { PLANETS } from '../src/data/planets';
import { MissionRun, type MissionNews } from '../src/logic/adventure/missionRun';
import { talkSeconds } from '../src/logic/talk';
import type { Terrain } from '../src/logic/terrain';
import { startAdventure } from './playground';

const GROUND = 1000;
const flat = { groundY: () => GROUND } as unknown as Terrain;
const FAR = -5000;

/** Three things to find on flat ground, and then a machine. */
function errand(way?: ItemWay, hears?: readonly string[]): MissionRun {
  const mission: Mission = {
    title: 'A test',
    steps: [
      { do: 'collect', look: 'power-cell', spots: [{ x: 100 }, { x: 500 }, { x: 900 }], text: 'Find 3', ...(way && { way }), ...(hears && { hears }) },
      { do: 'use', look: 'antenna', at: { x: 1500 }, seconds: 1, hint: 'Hold', text: 'Use it' },
    ],
    reward: 1,
    swift: 1,
  };
  return new MissionRun(mission, flat);
}
const visit = (run: MissionRun, x: number, y = GROUND, isInAir = false): MissionNews | undefined => run.update(0.01, x, y, isInAir);

describe('the ways to find things', () => {
  it('are different on every planet', () => {
    const ways = PLANETS.flatMap(({ id }) =>
      adventureOf(id)!.mission.steps.flatMap((step) => (step.do === 'collect' && step.way ? step.way.is : [])),
    );
    expect(ways).toHaveLength(8);
    expect(new Set(ways).size).toBe(8);
  });

  it('can be as simple as walking there', () => {
    const run = errand();
    expect(visit(run, 300)).toBeUndefined();
    expect(visit(run, 500)).toMatchObject({ kind: 'item', index: 1, found: 1, total: 3 });
    visit(run, 100);
    expect(visit(run, 900)).toMatchObject({ kind: 'step' });
    expect(run.step?.do).toBe('use');
  });

  it('turned: somebody has to stop and hold the key', () => {
    const run = errand({ is: 'turned', seconds: 1, hint: 'Hold to turn' });
    expect(visit(run, 500)).toBeUndefined();
    const usable = run.machineAt(500, GROUND);
    expect(usable).toMatchObject({ item: 1, hint: 'Hold to turn' });
    expect(run.use(usable?.item)).toMatchObject({ kind: 'item', index: 1 });
    expect(run.machineAt(500, GROUND)).toBeUndefined();
  });

  it('blown: the wind carries them there and back', () => {
    const run = errand({ is: 'blown', to: [{ x: 200 }, { x: 600 }, { x: 1000 }], restSeconds: 2, flySeconds: 1 });
    const places = new Set<number>();
    for (let t = 0; t < 12; t += 0.01) {
      run.update(0.01, FAR, GROUND);
      const { x } = run.placeOf(0);
      expect(x).toBeGreaterThanOrEqual(100);
      expect(x).toBeLessThanOrEqual(200);
      places.add(Math.round(x));
    }
    expect(places.has(100) && places.has(200)).toBe(true);
  });

  it('guided: only the next one can be found', () => {
    const run = errand({ is: 'guided' });
    expect(visit(run, 500)).toBeUndefined();
    expect(visit(run, 100)).toMatchObject({ kind: 'item', index: 0 });
    expect(visit(run, 500)).toMatchObject({ kind: 'item', index: 1 });
  });

  it('folded: only a pulse opens them', () => {
    const run = errand({ is: 'folded', hint: 'Open it' });
    expect(visit(run, 500)).toBeUndefined();
    expect(run.feelPulse(300, GROUND, 100)).toBeUndefined();
    expect(run.feelPulse(450, GROUND, 100)).toMatchObject({ kind: 'item', index: 1 });
  });

  it('melting: whoever is too slow starts again, and whoever is quick is safe', () => {
    const run = errand({ is: 'melting', seconds: 5 });
    expect(run.meltsIn).toBeUndefined();
    visit(run, 100);
    expect(run.meltsIn).toBe(5);
    visit(run, 500);
    visit(run, 900);
    // Now they have to be used in time.
    expect(run.step?.do).toBe('use');
    expect(run.update(5.1, FAR, GROUND)).toEqual({ kind: 'melted' });
    expect(run.step?.do).toBe('collect');
    expect(run.collected.size).toBe(0);
    for (const x of [100, 500, 900]) visit(run, x);
    run.use();
    expect(run.isDone).toBe(true);
    expect(run.update(9, FAR, GROUND)).toBeUndefined();
  });

  it('hanging: somebody has to jump against them', () => {
    const run = errand({ is: 'hanging', height: 80, hint: 'Jump' });
    expect(visit(run, 500)).toBeUndefined();
    expect(visit(run, 500, GROUND - 80 - MISSION.bellHeight / 2, true)).toMatchObject({ kind: 'item', index: 1 });
  });

  it('hidden: they get louder on the way to them', () => {
    const run = errand({ is: 'hidden', seenFrom: 80, heardFrom: 400 });
    expect(run.loudnessAt(FAR, GROUND)).toBe(0);
    const [far, near] = [run.loudnessAt(1250, GROUND)!, run.loudnessAt(950, GROUND)!];
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
  });

  it('circling: they go around their spot', () => {
    const run = errand({ is: 'circling', width: 60, height: 30, seconds: 4 });
    const xs: number[] = [];
    for (let t = 0; t < 4; t += 0.01) {
      run.update(0.01, FAR, GROUND);
      xs.push(run.placeOf(1).x);
    }
    expect(Math.min(...xs)).toBeCloseTo(440, 0);
    expect(Math.max(...xs)).toBeCloseTo(560, 0);
  });
});

describe('listening to Lima', () => {
  const words = ['Hello? Is this on?'];
  const listening = (): MissionRun => {
    const run = new MissionRun(
      { title: '', reward: 1, swift: 1, steps: [
        { do: 'use', look: 'antenna', at: { x: 0 }, seconds: 1, hint: '', text: '' },
        { do: 'use', look: 'antenna', at: { x: 100 }, seconds: 1, hint: '', text: '', hears: words },
      ] },
      flat,
    );
    run.use();
    return run;
  };

  it('comes before the next step, and nothing can be done meanwhile', () => {
    const run = listening();
    expect(run.isListening).toBe(true);
    expect(run.machineAt(100, GROUND)).toBeUndefined();
    expect(run.goalFrom(0)).toBeUndefined();
    expect(run.update(talkSeconds(words) + 0.1, 100, GROUND)).toEqual({ kind: 'heard' });
    expect(run.machineAt(100, GROUND)).toBeDefined();
  });

  it('is safe: neither the cold nor a creature hurts meanwhile', () => {
    for (const isLimaTalking of [false, true]) {
      const { run, put, play, kinds } = startAdventure('trappist-1e');
      const wishling = run.creatures.find(({ kind }) => kind === 'wishling')!;
      put(wishling.x);
      // The suit has had enough, and somebody hungry is right here.
      run.comfort = 0;
      play(20, {}, () => void (run.isLimaTalking = isLimaTalking));
      const hits = kinds().filter((kind) => /^(hurt|down)/.test(kind));
      if (isLimaTalking) expect(hits).toEqual([]);
      else expect(hits.length).toBeGreaterThan(2);
    }
  });

  it('is over sooner for somebody who reads fast', () => {
    const run = listening();
    run.hurry(1);
    expect(run.update(0.02, 100, GROUND)).toBeUndefined();
    run.hurry(60);
    expect(run.isListening).toBe(true);
    expect(run.update(0.02, 100, GROUND)).toEqual({ kind: 'heard' });
    run.hurry(60);
    expect(run.isListening).toBe(false);
  });
});
