import Phaser from 'phaser';
import type { Rgb } from '../color';
import { DEPTH } from '../kit';
import { isSelfLit } from '../selfLit';

type Tinted = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Tint & { depth: number; blendMode: number; visible: boolean };
type Corners = readonly [number, number, number, number];

/**
 * What is left of every color at night, from the sky to the explorer. Far things
 * turn blue, and whatever you have to see well stays a bit brighter.
 */
const NIGHT: readonly { below: number; keeps: Rgb }[] = [
  { below: DEPTH.far, keeps: [0.2, 0.16, 0.4] },
  { below: DEPTH.behindLand, keeps: [0.2, 0.19, 0.42] },
  { below: DEPTH.land, keeps: [0.25, 0.23, 0.46] },
  { below: DEPTH.targets, keeps: [0.33, 0.32, 0.58] },
  { below: DEPTH.explorer, keeps: [0.5, 0.49, 0.72] },
  { below: DEPTH.explorer + 6, keeps: [0.72, 0.72, 0.92] },
  { below: DEPTH.marks, keeps: [0.4, 0.4, 0.66] },
];
const WHITE = 0xffffff;

/**
 * Lets the night fall over everything that is painted, without a single new
 * picture: for the length of one drawing, every picture is colored a little.
 * Lights are left alone, so they glow in the dark all by themselves.
 */
export class Nightfall {
  /** How dark the painted world is, from 0 to 1. */
  dusk = 0;
  /** The part of the starlight that is really missing, from 0 to 1. */
  missing = 0;
  private readonly colored: { object: Tinted; corners: Corners }[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    const { PRE_RENDER, RENDER, SHUTDOWN } = Phaser.Scenes.Events;
    scene.events.on(PRE_RENDER, this.fall).on(RENDER, this.lift);
    scene.events.once(SHUTDOWN, () => scene.events.off(PRE_RENDER, this.fall).off(RENDER, this.lift));
  }

  private readonly fall = (): void => {
    const { dusk, missing } = this;
    if (dusk < 0.002 && missing < 0.002) return;
    const layers = NIGHT.map(({ below, keeps }) => ({
      below,
      keeps: keeps.map((share) => (1 + (share - 1) * dusk) * (1 - missing)) as unknown as Rgb,
    }));
    for (const object of this.scene.children.list as Tinted[]) {
      if (!object.visible || object.tintTopLeft === undefined || isSelfLit(object)) continue;
      if (object.blendMode === Phaser.BlendModes.ADD) continue;
      const layer = layers.find(({ below }) => object.depth < below);
      if (!layer) continue;
      const corners: Corners = [object.tintTopLeft, object.tintTopRight, object.tintBottomLeft, object.tintBottomRight];
      this.colored.push({ object, corners });
      const [a, b, c, d] = corners;
      if (a === b && a === c && a === d) object.setTint(darken(a, layer.keeps));
      else object.setTint(darken(a, layer.keeps), darken(b, layer.keeps), darken(c, layer.keeps), darken(d, layer.keeps));
    }
  };

  private readonly lift = (): void => {
    for (const { object, corners } of this.colored) object.setTint(...corners);
    this.colored.length = 0;
  };
}

function darken(color: number, [red, green, blue]: Rgb): number {
  const [r, g, b] = color === WHITE ? [255, 255, 255] : [(color >> 16) & 255, (color >> 8) & 255, color & 255];
  return (Math.round(r * red) << 16) | (Math.round(g * green) << 8) | Math.round(b * blue);
}
