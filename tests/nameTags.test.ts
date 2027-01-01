import { describe, expect, it } from 'vitest';
import type { Moment } from '../src/art/kit';
import { VIEW } from '../src/config/tuning';
import { adventureOf } from '../src/data/adventures';
import { PLANETS, planetById } from '../src/data/planets';
import type { WorldLabel } from '../src/ui/worldLabels';
import { nameTags } from '../src/surface/nameTags';
import { startAdventure } from './playground';

function tagsAt(planetId: string, x: number, y = 560): WorldLabel[] {
  const { run, terrain } = startAdventure(planetId);
  const [scrollX, scrollY] = [x - VIEW.width / 2, y - VIEW.height / 2];
  const moment: Moment = {
    seconds: 0, time: 0, along: 0, gust: 0, back: 0, dusk: 0, scrollX, scrollY, explorer: { x, y, stepped: false },
  };
  return nameTags(run, planetById(planetId), terrain, moment);
}

describe('name tags in Reality View', () => {
  const places = PLANETS.filter(({ id }) => adventureOf(id));

  it.each(places)('never hides that something is imagined: $name', ({ id, layout }) => {
    for (let y = 360; y <= layout.height; y += 500) {
      for (let x = 0; x <= layout.width; x += 200) {
        const tags = tagsAt(id, x, y);
        expect(new Set(tags.map((tag) => tag.id)).size).toBe(tags.length);
        for (const { tag, text } of tags) {
          expect(tag).toBe('imagined');
          expect(text).not.toBe('');
        }
      }
    }
  });

  it.each(places)('names every creature: $name', ({ id }) => {
    const { run } = startAdventure(id);
    run.creatures.forEach((creature, index) => {
      const isNamed = (y: number): boolean => tagsAt(id, creature.x, y).some((tag) => tag.id === `creature-${index}`);
      expect(isNamed(creature.y)).toBe(creature.mood !== 'hidden');
      // Far below it, its name would only be in the way.
      expect(isNamed(creature.y + VIEW.height)).toBe(false);
    });
  });

  it('follows the frost that runs after you', () => {
    const { run, terrain, play, put } = startAdventure('trappist-1f', { stepsDone: 1 });
    const { x } = run.mission.step!.do === 'use' ? run.mission.step!.at : { x: 0 };
    put(x);
    run.useMachine();
    play(1);
    const [scrollX, scrollY] = [run.chase.front! - 300, 1200];
    const moment: Moment = {
      seconds: 0, time: 0, along: 0, gust: 0, back: 0, dusk: 0, scrollX, scrollY, explorer: { x, y: 1700, stepped: false },
    };
    const chase = nameTags(run, planetById('trappist-1f'), terrain, moment).find(({ id }) => id === 'chase');
    expect(chase).toMatchObject({ text: 'Quick frost', tag: 'imagined', x: 300 });
  });

  it('says that the glass in the wind is a theory, because it hurts in Reality View too', () => {
    const { run, terrain, play } = startAdventure('hd-189733-b', { changes: { creatures: [], guardian: undefined } });
    const moment: Moment = {
      seconds: 0, time: 0, along: 0, gust: 0, back: 0, dusk: 0, scrollX: 0, scrollY: 0, explorer: { x: 0, y: 0, stepped: false },
    };
    const tagNow = (): WorldLabel | undefined =>
      nameTags(run, planetById('hd-189733-b'), terrain, moment).find(({ id }) => id === 'glass');
    expect(tagNow()).toBeUndefined();
    for (let left = 60; left > 0 && run.glass!.rhythm.stage !== 'here'; left -= 0.1) play(0.1);
    expect(run.glass!.rhythm.stage).toBe('here');
    expect(tagNow()).toMatchObject({ text: 'Flying glass', tag: 'theory' });
  });

  it('gives a staircase of dream stones one tag, and single stones their own', () => {
    const textsAt = (id: string, x: number): string[] =>
      tagsAt(id, x).filter((tag) => tag.id.startsWith('phantom')).map((tag) => tag.text);
    expect(textsAt('55-cancri-e', 2440)).toEqual(['Dream stones']);
    expect(textsAt('trappist-1e', 1200)).toEqual(['Dream stone', 'Dream stone']);
  });
});
