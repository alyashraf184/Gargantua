import { describe, expect, it } from 'vitest';
import { TRAVEL, VIEW } from '../src/config/tuning';

describe('tuning numbers', () => {
  it('draws the game at 1280 by 720', () => {
    expect(VIEW).toEqual({ width: 1280, height: 720 });
  });

  it('keeps the travel animation between 3 and 5 seconds', () => {
    expect(TRAVEL.seconds).toBeGreaterThanOrEqual(3);
    expect(TRAVEL.seconds).toBeLessThanOrEqual(5);
  });
});
