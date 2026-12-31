import type Phaser from 'phaser';
import { describe, expect, it } from 'vitest';
import { VIEW, WIDE_VIEW } from '../src/config/tuning';
import { CameraRig } from '../src/surface/cameraRig';

const WORLD = { width: 6400, height: 1200 };
const START = { x: 3000, y: 800 };

/** Remembers where it was pointed, and says where a spot of the world lands on the screen. */
function fakeCamera(sharpness: number) {
  const at = { origin: 0, zoom: 1, x: 0, y: 0 };
  const camera = {
    scene: { scale: { width: VIEW.width * sharpness } },
    setOrigin(origin: number) {
      at.origin = origin;
      return camera;
    },
    setZoom(zoom: number) {
      at.zoom = zoom;
      return camera;
    },
    setScroll(x: number, y: number) {
      Object.assign(at, { x, y });
      return camera;
    },
  };
  const across = (x: number): number => {
    const corner = at.origin * VIEW.width * sharpness;
    return (corner + (x - at.x - corner) * at.zoom) / sharpness;
  };
  return { camera: camera as unknown as Phaser.Cameras.Scene2D.Camera, across };
}

describe.each([1, 1.5, 2])('the camera with %s dots per pixel', (sharpness) => {
  it('never jumps when the view opens, not even while somebody rests', () => {
    for (const calm of [0, 0.5, 1]) {
      const { camera, across } = fakeCamera(sharpness);
      const rig = new CameraRig([camera], WORLD, START);
      const edges = (back: number): number[] => {
        rig.back = back;
        rig.setCalm(calm);
        rig.jumpTo(START);
        return [START.x - 500, START.x, START.x + 500].map(across);
      };
      const before = edges(0);
      edges(0.0001).forEach((x, i) => expect(x).toBeCloseTo(before[i]!, 0));
    }
  });

  it('shows more of the world from afar, and never what is behind its end', () => {
    const { camera, across } = fakeCamera(sharpness);
    const rig = new CameraRig([camera], WORLD, START);
    rig.back = WIDE_VIEW.arrival;
    for (const x of [0, 3000, WORLD.width]) {
      rig.jumpTo({ x, y: START.y });
      expect(across(0)).toBeLessThanOrEqual(0.5);
      expect(across(WORLD.width)).toBeGreaterThanOrEqual(VIEW.width - 0.5);
    }
  });
});
