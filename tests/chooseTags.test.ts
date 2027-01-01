import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/data/planets';
import { chooseTags } from '../src/logic/chooseTags';
import { hushFor } from '../src/surface/honestLabels';
import type { WorldLabel } from '../src/ui/worldLabels';

const label = (id: string, text: string, x: number): WorldLabel => ({ id, text, tag: 'imagined', x, y: 0 });
const byX = ({ x }: WorldLabel): number => Math.abs(x);
const nobody = (): boolean => false;
const idsOf = (labels: readonly WorldLabel[]): string[] => labels.map(({ id }) => id);

describe('which name tags are shown', () => {
  it('never says the same words twice, and the closest thing gets them', () => {
    const all = [label('far', 'Dream stone', 300), label('near', 'Dream stone', 40), label('you', 'You', 0)];
    expect(idsOf(chooseTags(all, byX, nobody))).toEqual(['near', 'you']);
  });

  it('shows the same words twice if one is measured and one is not', () => {
    const all: WorldLabel[] = [label('a', 'Not scanned yet', 10), { ...label('b', 'Not scanned yet', 90), tag: 'measured' }];
    expect(chooseTags(all, byX, nobody)).toHaveLength(2);
  });

  it('shows the four closest ones, and keeps their order', () => {
    const all = [500, 30, 400, 10, 20, 40].map((x) => label(`at-${x}`, `Thing ${x}`, x));
    expect(idsOf(chooseTags(all, byX, nobody))).toEqual(['at-30', 'at-10', 'at-20', 'at-40']);
  });

  it('hushes everything but the light that carries you', () => {
    const [path] = PLANETS.flatMap(({ layout }) => layout.lightPaths ?? []);
    const light = label(`path-${path.shape}`, path.name, 900);
    const all = hushFor(path, [label('a', 'A', 1), label('b', 'B', 2), light]);
    expect(idsOf(chooseTags(all, byX, nobody))).toEqual([light.id]);
    // What is on the screen already stays a moment longer. That way it can fade, and does not just vanish.
    expect(idsOf(chooseTags(all, byX, ({ id }) => id === 'b'))).toEqual(['b', light.id]);
  });
});
