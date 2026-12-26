import { describe, expect, it } from 'vitest';
import { freeTop, type Box } from '../src/logic/freePlace';
import { Random } from '../src/art/random';

const GAP = 6;
const LOWEST = 300;
const box = (left: number, top: number, width = 100, height = 30): Box => ({ left, top, width, height });
const place = (wish: Box, ...others: Box[]): number | undefined => freeTop(wish, others, GAP, LOWEST);

describe('finding room for a name tag', () => {
  it('stays where it wants to be if nothing is in the way', () => {
    expect(place(box(0, 50))).toBe(50);
    expect(place(box(0, 50), box(200, 50), box(0, 120))).toBe(50);
  });

  it('takes the shortest way around another tag', () => {
    expect(place(box(0, 60), box(20, 50))).toBe(86);
    expect(place(box(0, 40), box(20, 50))).toBe(14);
  });

  it('goes on until it is really free', () => {
    expect(place(box(0, 60), box(0, 50), box(0, 90))).toBe(14);
    expect(place(box(0, 60), box(0, 50), box(0, 90), box(0, 10))).toBe(126);
  });

  it('never leaves its part of the screen', () => {
    expect(place(box(0, 290), box(0, 285))).toBe(249);
    expect(place(box(0, 5), box(0, 10))).toBe(46);
  });

  it('says so if there is no room at all', () => {
    expect(place(box(0, 40), box(0, 0, 100, 400))).toBeUndefined();
  });

  it('never lets two tags touch', () => {
    const random = new Random('tags');
    for (let round = 0; round < 200; round++) {
      const placed: Box[] = [];
      for (let i = 0; i < 6; i++) {
        const wish = box(random.next() * 200, random.next() * LOWEST);
        const top = place(wish, ...placed);
        if (top !== undefined) placed.push({ ...wish, top });
      }
      placed.forEach((a, i) =>
        placed.slice(i + 1).forEach((b) => {
          const isBeside = a.left + a.width <= b.left || b.left + b.width <= a.left;
          const distance = Math.max(b.top - a.top - a.height, a.top - b.top - b.height);
          expect(isBeside || distance > GAP - 0.1).toBe(true);
        }),
      );
    }
  });
});
