import { describe, expect, it } from 'vitest';
import { PaceWatch, sharpnessFor } from '../src/logic/sharpness';

const PICTURE = { width: 1280, height: 720 };
const onScreen = (width: number, height: number, dotsPerPixel = 1): number =>
  sharpnessFor({ width, height, dotsPerPixel }, PICTURE);

describe('how sharp the picture is', () => {
  it('has one dot for every dot of common screens', () => {
    expect(onScreen(1280, 720)).toBe(1);
    expect(onScreen(1600, 900)).toBe(1.25);
    expect(onScreen(1920, 1080)).toBe(1.5);
    expect(onScreen(2560, 1440)).toBe(2);
  });

  it('counts real dots when Windows shows everything larger', () => {
    expect(onScreen(2048, 1152, 1.25)).toBe(2);
    expect(onScreen(1536, 864, 1.25)).toBe(1.5);
  });

  it('fits the picture into screens with another shape', () => {
    expect(onScreen(1920, 1200)).toBe(1.5);
    expect(onScreen(3440, 1440)).toBe(2);
  });

  it('uses fewer dots with little memory', () => {
    const screen = { width: 2560, height: 1440, dotsPerPixel: 1 };
    expect(sharpnessFor({ ...screen, memory: 4 }, PICTURE)).toBe(1.5);
    expect(sharpnessFor({ ...screen, memory: 8 }, PICTURE)).toBe(2);
  });

  it('stays between one and two dots per pixel', () => {
    expect(onScreen(800, 600)).toBe(1);
    expect(onScreen(3840, 2160)).toBe(2);
    expect(onScreen(Number.NaN, Number.NaN)).toBe(1);
  });
});

describe('noticing a slow computer', () => {
  const play = (watch: PaceWatch, frames: number, framesPerSecond: number): PaceWatch => {
    for (let i = 0; i < frames; i++) watch.add(1 / framesPerSecond);
    return watch;
  };

  it('is happy with a smooth game', () => {
    expect(play(new PaceWatch(), 5000, 60).isTooSlow).toBe(false);
  });

  it('forgives a short hiccup', () => {
    const watch = play(new PaceWatch(), 20, 10);
    expect(play(watch, 5000, 60).isTooSlow).toBe(false);
  });

  it('does not mind the long moment in which a scene is painted', () => {
    const watch = new PaceWatch();
    for (let i = 0; i < 5; i++) {
      watch.add(8);
      play(watch, 400, 60);
    }
    expect(watch.isTooSlow).toBe(false);
  });

  it('helps the slowest computers within seconds', () => {
    expect(play(new PaceWatch(), 12, 3).isTooSlow).toBe(true);
  });

  it('notices when it stays slow, and remembers it', () => {
    const watch = play(new PaceWatch(), 400, 25);
    expect(watch.isTooSlow).toBe(true);
    expect(play(watch, 5000, 60).isTooSlow).toBe(true);
  });
});
