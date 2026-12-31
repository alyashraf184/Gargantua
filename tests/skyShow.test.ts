import { describe, expect, it } from 'vitest';
import { METEORS } from '../src/config/adventureTuning';
import { SKY_SHOW, VIEW, WIDE_VIEW } from '../src/config/tuning';
import { PLANETS, planetById, systemOf } from '../src/data/planets';
import type { GrandSky } from '../src/data/types';
import { shardsEarned } from '../src/logic/adventure/purse';
import { meteorShardId, meteorShardsFound } from '../src/logic/adventure/saved';
import { isInside } from '../src/logic/adventure/shadows';
import { innerNeighbors } from '../src/logic/neighbors';
import { SkyShow, type Below, type ShowKind } from '../src/logic/skyShow';
import { WideView, type Wish } from '../src/logic/wideView';
import { canSee, onScreen } from '../src/view';
import { startAdventure } from './playground';

const ID = 'trappist-1e';
const FRAME = 1 / 60;
const PLAN: GrandSky = { vistas: [], first: 10, every: 20, crossing: ['d', 'c'] };
const CALM: Below = { isCalm: true, isInDanger: false, isStarHigh: true };

/** Lets time go by. @returns what began, and when */
function watch(show: SkyShow, seconds: number, below: Partial<Below> = {}, look?: () => void): { kind: ShowKind; at: number }[] {
  const began: { kind: ShowKind; at: number }[] = [];
  for (let at = 0; at < seconds; at += FRAME) {
    const kind = show.update(FRAME, { ...CALM, ...below });
    if (kind) began.push({ kind, at });
    look?.();
  }
  return began;
}

describe('the big moments of the sky', () => {
  it('come after a while, and take turns', () => {
    const began = watch(new SkyShow(PLAN), 180);
    expect(began[0]!.at).toBeCloseTo(PLAN.first, 0);
    expect(began.map(({ kind }) => kind)).toEqual(['crossing', 'shower', 'crossing', 'shower']);
    const between = began[1]!.at - began[0]!.at;
    expect(between).toBeCloseTo(SKY_SHOW.crossing.seconds + PLAN.every, 0);
  });

  it('never begin while something is going on', () => {
    const show = new SkyShow(PLAN);
    expect(watch(show, 60, { isCalm: false })).toEqual([]);
    // But then they do not let anybody wait again.
    const [first] = watch(show, 5);
    expect(first!.at).toBeCloseTo(SKY_SHOW.calmSeconds, 1);
  });

  it('can be seen by somebody who is almost always busy', () => {
    const show = new SkyShow(PLAN);
    const began: ShowKind[] = [];
    // Two calm seconds, and then ten seconds with a creature, a message, or both.
    for (let at = 0; at < 120; at += FRAME) {
      const kind = show.update(FRAME, { ...CALM, isCalm: at % 12 < 2 });
      if (kind) began.push(kind);
    }
    expect(began).toEqual(['crossing', 'shower']);
  });

  it('are saved for a big moment as long as there is a mission', () => {
    const show = new SkyShow(PLAN);
    const wait = (seconds: number): void => {
      for (let at = 0; at < seconds; at += FRAME) expect(show.update(FRAME, CALM, true)).toBeUndefined();
    };
    wait(300);
    // Then somebody down there does something wonderful, and the sky answers at once.
    show.begin('crossing');
    expect(show.kind).toBe('crossing');
    wait(SKY_SHOW.crossing.seconds + 1);
    expect(show.kind).toBeUndefined();
    // After the mission, they come by themselves again.
    expect(watch(show, PLAN.every + 5).map(({ kind }) => kind)).toEqual(['shower']);
  });

  it('show no crossing while the star is behind the hills', () => {
    expect(watch(new SkyShow(PLAN), 100, { isStarHigh: false }).map(({ kind }) => kind)).toEqual(['shower', 'shower']);
  });

  it('let another planet cross every time', () => {
    const show = new SkyShow(PLAN);
    const names: string[] = [];
    watch(show, 340, {}, () => {
      if (show.passage !== undefined && names.at(-1) !== show.crosser) names.push(show.crosser);
    });
    expect(names).toEqual(['d', 'c', 'd', 'c']);
  });

  it('never change the light quickly, not even if somebody has to run', () => {
    for (const runsAt of [Infinity, 14, 30, 70]) {
      const show = new SkyShow(PLAN);
      let before = 0;
      let fastest = 0;
      for (let at = 0; at < 110; at += FRAME) {
        show.update(FRAME, { ...CALM, isInDanger: at > runsAt && at < runsAt + 4 });
        fastest = Math.max(fastest, Math.abs(show.dusk - before) / FRAME);
        before = show.dusk;
      }
      // A flash would be a jump within a tenth of a second.
      expect(fastest).toBeLessThan(0.8);
    }
  });

  it('end early if somebody has to run', () => {
    const show = new SkyShow(PLAN);
    watch(show, PLAN.first + 8);
    expect(show.dusk).toBeGreaterThan(0.8);
    watch(show, SKY_SHOW.hurrySeconds + 0.1, { isInDanger: true });
    expect(show.kind).toBeUndefined();
    expect(show.dusk).toBe(0);
  });

  it('are completely dark while the planet is in front of the star', () => {
    const show = new SkyShow(PLAN);
    watch(show, 45, {}, () => {
      if (show.passage !== undefined && Math.abs(show.passage) < 0.5) expect(show.dusk).toBeGreaterThan(0.95);
    });
  });
});

describe('planets with big moments', () => {
  const planets = PLANETS.filter(({ grandSky }) => grandSky);

  it('exist', () => expect(planets.map(({ id }) => id)).toEqual([ID]));

  it.each(planets.map((it) => [it.name, it] as const))('%s: only planets that really pass by cross the star', (_, planet) => {
    const names = innerNeighbors(planet, systemOf(planet)).map(({ name }) => name);
    for (const name of planet.grandSky!.crossing) expect(names).toContain(name);
  });

  it.each(planets.map((it) => [it.name, it] as const))('%s: the view opens up inside the world', (_, planet) => {
    for (const { from, to } of planet.grandSky!.vistas) {
      expect(from).toBeGreaterThan(0);
      expect(to).toBeGreaterThan(from);
      expect(to).toBeLessThan(planet.layout.width);
    }
  });
});

describe('the logbook of TRAPPIST-1 e', () => {
  it('says how long a planet really needs to cross the star', () => {
    const planet = planetById(ID);
    const system = systemOf(planet);
    const orbit = planet.orbitAu.value;
    const starRadius = (system.starRadiusSuns.value * 695_700) / 149_597_871;
    for (const name of planet.grandSky!.crossing) {
      const inner = system.planets.find((it) => it.name === name)!.orbitAu;
      // Kepler: the closer to the star, the faster. One year is 1 here.
      const turnsPerYear = (orbit / inner) ** 1.5 - 1;
      // How quickly it moves across the sky, in angles per year, when it is exactly between us and the star.
      const speed = (2 * Math.PI * turnsPerYear * inner) / (orbit - inner);
      const { widthInStars } = innerNeighbors(planet, system).find((it) => it.name === name)!;
      const way = ((2 * starRadius) / orbit) * (1 + widthInStars);
      const minutes = (way / speed) * planet.yearDays.value * 24 * 60;
      expect(minutes).toBeGreaterThan(25);
      expect(minutes).toBeLessThan(45);
    }
    expect(planet.artNotes.join(' ')).toContain('about half an hour');
  });
});

describe('the wide view', () => {
  const VISTA: Wish = { back: WIDE_VIEW.vista, up: 0 };
  const USUAL: Wish = { back: 0, up: 0 };
  const step = (wide: WideView, seconds: number, wish = VISTA, around = {}): void => {
    for (let at = 0; at < seconds; at += FRAME) wide.update(FRAME, wish, { isInDanger: false, isStanding: true, ...around });
  };

  it('opens slowly, and never too far', () => {
    const wide = new WideView();
    step(wide, 0.3);
    expect(wide.back).toBeLessThan(WIDE_VIEW.vista * 0.15);
    let widest = 0;
    for (let i = 0; i < 20; i++) {
      step(wide, 0.5);
      widest = Math.max(widest, wide.back);
    }
    expect(widest).toBeCloseTo(WIDE_VIEW.vista, 3);
  });

  it('does not begin or end during a jump', () => {
    const wide = new WideView();
    step(wide, 3, VISTA, { isStanding: false });
    expect(wide.back).toBe(0);
    step(wide, 6);
    step(wide, 3, USUAL, { isStanding: false });
    expect(wide.back).toBeCloseTo(WIDE_VIEW.vista, 3);
  });

  it('comes back quickly in danger', () => {
    const wide = new WideView();
    step(wide, 6);
    step(wide, 1.2, VISTA, { isInDanger: true });
    expect(wide.back).toBeLessThan(WIDE_VIEW.vista * 0.06);
  });

  it('keeps the middle of the picture where it is, and shows more on all sides', () => {
    const usual = { scrollX: 1000, scrollY: 300 };
    const wide = { ...usual, back: 0.25 };
    const middle = { x: 1000 + VIEW.width / 2, y: 300 + VIEW.height / 2 };
    expect(onScreen(wide, middle.x, middle.y)).toEqual({ x: VIEW.width / 2, y: VIEW.height / 2 });
    expect(onScreen(usual, 1100, 400)).toEqual({ x: 100, y: 100 });
    expect(onScreen(wide, 1000 - 160, 300 - 90)).toEqual({ x: 0, y: 0 });
    expect(canSee(usual, 900, 50)).toBe(false);
    expect(canSee(wide, 900, 50)).toBe(true);
  });
});

describe('shards that fall from the sky', () => {
  /** Nothing else is going on, and it rains. */
  function rain(x: number, changes = {}) {
    const game = startAdventure(ID, { changes: { creatures: [], flares: undefined, winds: [], shards: [], ...changes } });
    game.put(x);
    game.run.isSkyBusy = true;
    game.run.meteors.begin();
    game.run.meteors.isRaining = true;
    const caught = (): number => game.events.filter((it) => it.kind === 'meteor' && it.what === 'caught').length;
    return { ...game, caught };
  }

  it('can be caught by somebody who runs to them, and never hurt', () => {
    const { run, walker, play, caught, kinds } = rain(3300);
    const { starts, stops } = SKY_SHOW.shower;
    for (let at = 0; at < stops - starts + 6; at += 0.1) {
      run.meteors.isRaining = at < stops - starts;
      const next = [...run.meteors.flying].sort((a, b) => a.left - b.left)[0];
      const way = next ? next.goal.x - walker.x : 0;
      play(0.1, { direction: Math.abs(way) < 8 ? 0 : way < 0 ? -1 : 1 });
    }
    expect(caught()).toBeGreaterThanOrEqual(METEORS.prizes);
    expect(kinds().filter((it) => it.startsWith('hurt'))).toEqual([]);
  });

  it('lie there for a moment, and then they are gone', () => {
    const { run, play, caught } = rain(3300);
    play(0.1);
    run.meteors.isRaining = false;
    expect(run.meteors.flying).toHaveLength(1);
    play(METEORS.fallSeconds + METEORS.glowSeconds - 0.5);
    expect(run.meteors.flying).toHaveLength(1);
    play(1);
    expect(run.meteors.flying).toHaveLength(0);
    expect(caught()).toBe(0);
  });

  it('never lead anybody into the heat, the cold, or a wall', () => {
    const { layout } = planetById(ID);
    for (let x = 100; x < 6300; x += 210) {
      const { play, events } = rain(x);
      play(9);
      for (const event of events) {
        if (event.kind !== 'meteor' || event.what !== 'falls') continue;
        expect(isInside(layout.harsh, event.x)).toBe(false);
        expect(event.x).toBeGreaterThan(0);
        expect(event.x).toBeLessThan(layout.width);
      }
    }
  });

  it('come to somebody who stays where they are, from both sides', () => {
    const { play, events } = rain(3300);
    play(16);
    const falls = events.filter((it) => it.kind === 'meteor' && it.what === 'falls');
    expect(falls.length).toBeGreaterThanOrEqual(7);
    expect(falls.some((it) => 'x' in it && it.x < 3300)).toBe(true);
    expect(falls.some((it) => 'x' in it && it.x > 3300)).toBe(true);
  });

  it('count in the workshop, but only a few of them on every planet', () => {
    const nothing = { shards: new Set<string>(), steps: new Set<string>(), upgrades: new Set<string>() };
    const some = new Set([0, 1].map((index) => meteorShardId(ID, index)));
    const all = new Set(Array.from({ length: 50 }, (_, index) => meteorShardId(ID, index)));
    expect(meteorShardsFound(ID, some)).toBe(2);
    expect(shardsEarned(PLANETS, { ...nothing, shards: some })).toBe(2);
    expect(shardsEarned(PLANETS, { ...nothing, shards: all })).toBe(METEORS.prizes);
  });
});

describe('danger during a big moment', () => {
  it('waits: no flare begins', () => {
    const game = startAdventure(ID, { changes: { creatures: [] } });
    game.run.isSkyBusy = true;
    game.play(70);
    expect(game.kinds().filter((it) => it === 'flare')).toEqual([]);
    game.run.isSkyBusy = false;
    game.play(45);
    expect(game.kinds()).toContain('flare');
  });

  it('waits: no creature hunts', () => {
    const hunts = (isSkyBusy: boolean): string[] => {
      const game = startAdventure(ID, { changes: { flares: undefined } });
      game.put(3445);
      game.run.isSkyBusy = isSkyBusy;
      game.play(12);
      return game.kinds().filter((it) => it.startsWith('hurt') || it === 'creature strikes');
    };
    expect(hunts(true)).toEqual([]);
    expect(hunts(false).length).toBeGreaterThan(0);
  });
});
