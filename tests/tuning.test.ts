import { describe, expect, it } from 'vitest';
import { VIEW } from '../src/config/tuning';

describe('tuning numbers', () => {
  it('draws the game at 1280 by 720', () => {
    expect(VIEW).toEqual({ width: 1280, height: 720 });
  });
});
