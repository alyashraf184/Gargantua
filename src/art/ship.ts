import Phaser from 'phaser';
import { createGlow } from './glow';
import { DETAIL, paintTexture, placePicture, type Pen } from './paintTexture';
import { paintHull } from './shipParts/hull';
import { paintFoot, paintRod, paintSleeve } from './shipParts/legs';
import { paintFlame, paintRim, paintUnderlight } from './shipParts/light';
import { LEGS, NOZZLE_Y, PICTURES, WINDOW } from './shipParts/shape';
import { paintPilot, paintWindow } from './shipParts/window';
import {
  paintWireFlame,
  paintWireFoot,
  paintWireHull,
  paintWireRod,
  paintWireSleeve,
} from './shipParts/wire';

export type ShipStyle = 'painted' | 'wire';

export interface ShipOptions {
  style: ShipStyle;
  /** Keeps the flame steady. For the "reduced motion" setting. */
  calm?: () => boolean;
}

/** How far the legs give way when the ship simply stands there. */
export const RESTING_LEGS = 0.35;

/** How long the flame is in its picture. */
const FLAME_LENGTH = PICTURES.flame.height - PICTURES.flame.originY - 4;

type Part = 'hull' | 'sleeve' | 'rod' | 'foot' | 'flame';

const PAINTERS: Record<ShipStyle, Record<Part, (pen: Pen) => void>> = {
  painted: {
    hull: (pen) => {
      paintHull(pen);
      pen.translate(WINDOW.x, WINDOW.y);
      paintWindow(pen, false);
    },
    sleeve: paintSleeve,
    rod: paintRod,
    foot: paintFoot,
    flame: paintFlame,
  },
  wire: {
    hull: paintWireHull,
    sleeve: paintWireSleeve,
    rod: paintWireRod,
    foot: paintWireFoot,
    flame: paintWireFlame,
  },
};

interface Leg {
  side: -1 | 0 | 1;
  sleeve: Phaser.GameObjects.Image;
  rod: Phaser.GameObjects.Image;
}

/**
 * The ship, about 120 wide and 110 tall. Its x, y is the ground between its
 * feet, and turning it turns it around that point.
 */
export class Ship extends Phaser.GameObjects.Container {
  /** Everything visible. Flipped when the star shines from the left. */
  private readonly parts: Phaser.GameObjects.Container;
  private readonly hull: Phaser.GameObjects.Container;
  private readonly legs: Leg[];
  private readonly flame: Phaser.GameObjects.Image;
  /** Where the flame hits the ground, it runs to the left and to the right. */
  private readonly spread: readonly Phaser.GameObjects.Image[];
  private readonly lights: ShipLights | null;

  private wantedFlame = 0;
  private flameLevel = 0;
  /** From the feet down to the ground. */
  private room = Infinity;
  private seconds = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly options: ShipOptions,
  ) {
    super(scene);
    const { style } = options;
    const picture = (part: Part): Phaser.GameObjects.Image => {
      const size = PICTURES[part];
      return placePicture(scene, paintTexture(scene, `ship-${style}-${part}`, size, PAINTERS[style][part]), size);
    };

    this.flame = picture('flame');
    // Nearly flat, and a little upward at the ends.
    this.spread = [-1, 1].map((side) => picture('flame').setX(side * 3).setRotation(-side * (Math.PI / 2 + 0.1)));
    const feet: Phaser.GameObjects.Image[] = [];
    this.legs = ([0, -1, 1] as const).map((side) => {
      const foot = picture('foot').setX(side * LEGS.footX);
      feet.push(foot);
      return { side, sleeve: picture('sleeve'), rod: picture('rod').setPosition(foot.x, -5) };
    });
    // The middle leg stands behind the others, so it gets less light.
    const [back] = this.legs;
    if (back && style === 'painted') {
      for (const part of [back.sleeve, back.rod, feet[0]]) part?.setTint(0x8c7a94);
    }

    this.hull = new Phaser.GameObjects.Container(scene, 0, 0, [picture('hull')]);
    this.lights = style === 'painted' ? new ShipLights(scene, this.hull) : null;

    const legPictures = this.legs.map(({ sleeve, rod }, i) => [rod, sleeve, feet[i]!]);
    const [backLeg = [], ...frontLegs] = legPictures;
    this.parts = new Phaser.GameObjects.Container(scene, 0, 0, [
      ...backLeg,
      ...this.spread,
      this.flame,
      ...frontLegs.flat(),
      this.hull,
    ]);
    this.add(this.parts);
    this.setLegs(RESTING_LEGS).setFlame(0).setWindowGlow(1);
    this.showFlame();
  }

  /** 0 is stretched out, as in flight. 1 is pressed together, after a bump. */
  setLegs(compression: number): this {
    const hullY = -(LEGS.hullHeight - compression * LEGS.travel);
    this.hull.y = hullY;
    this.flame.y = hullY + NOZZLE_Y;
    for (const { side, sleeve, rod } of this.legs) {
      const hip = { x: side * LEGS.hipX, y: hullY + LEGS.hipY };
      const angle = Math.atan2(rod.y - hip.y, rod.x - hip.x) - Math.PI / 2;
      sleeve.setPosition(hip.x, hip.y).setRotation(angle);
      rod.setRotation(angle);
    }
    return this;
  }

  /** 0 is off, 1 is full thrust. The flame follows within a few frames. */
  setFlame(level: number): this {
    this.wantedFlame = Phaser.Math.Clamp(level, 0, 1);
    return this;
  }

  /** How far the feet are above the ground. The flame cannot burn into it, so it spreads to both sides. */
  setGround(distance: number): this {
    this.room = Math.max(0, distance);
    return this;
  }

  /** How bright the light in the window is, from 0 to 1. */
  setWindowGlow(level: number): this {
    this.lights?.setWindow(level);
    return this;
  }

  /** Show or hide the pilot behind the window. */
  setPilot(isInside: boolean): this {
    this.lights?.pilot.setVisible(isInside);
    return this;
  }

  /** The light of the local star on the edge of the hull. */
  setStarlight(color: number, from: 'left' | 'right', strength = 1): this {
    this.parts.scaleX = from === 'left' ? -1 : 1;
    this.lights?.rim.setTint(color).setAlpha(strength);
    return this;
  }

  /** Phaser calls this before every frame, with times in thousandths of a second. */
  preUpdate(_time: number, delta: number): void {
    const seconds = Math.min(delta / 1000, 0.1);
    this.seconds += seconds;
    // Quick to light, a little slower to go out.
    const speed = this.wantedFlame > this.flameLevel ? 22 : 12;
    this.flameLevel += (this.wantedFlame - this.flameLevel) * (1 - Math.exp(-speed * seconds));
    this.showFlame();
  }

  private showFlame(): void {
    const t = this.seconds;
    const flicker = this.options.calm?.() ? 0 : Math.sin(t * 41) * 0.05 + Math.sin(t * 67 + 1) * 0.05;
    const level = this.flameLevel;
    const wide = (0.38 + level * 0.12) * (1 - flicker * 0.4);
    const long = (0.14 + level * 0.36) * (1 + flicker);
    // The nozzle is a little higher than the feet. The last bit of the flame is too faint to see.
    const free = Math.min(1, (this.room - this.flame.y + 8) / (long * DETAIL * FLAME_LENGTH));
    const blocked = 1 - free;
    const solid = Math.min(1, level * 2.5);
    this.flame
      .setVisible(level > 0.02)
      .setScale(wide * (1 + blocked * 0.5), long * free)
      .setAlpha(solid);
    for (const flame of this.spread) {
      flame
        .setVisible(level > 0.02 && blocked > 0.02)
        .setY(Math.min(this.room, 1000) - 4)
        .setScale(wide * 0.62, long * blocked * 0.95)
        .setAlpha(solid * Math.min(1, blocked * 3));
    }
    this.lights?.setFlame(level * (1 + flicker));
  }
}

/** Glows and reflections. Only the painted ship has them. */
class ShipLights {
  readonly rim: Phaser.GameObjects.Image;
  readonly pilot: Phaser.GameObjects.Image;
  private readonly window: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;
  private readonly under: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, hull: Phaser.GameObjects.Container) {
    const picture = (name: string, paint: (pen: Pen) => void): Phaser.GameObjects.Image =>
      placePicture(scene, paintTexture(scene, `ship-${name}`, PICTURES.hull, paint), PICTURES.hull);
    const inWindow = (paint: (pen: Pen) => void) => (pen: Pen) => {
      pen.translate(WINDOW.x, WINDOW.y);
      paint(pen);
    };

    this.window = picture('window-lit', inWindow((pen) => paintWindow(pen, true)));
    this.pilot = picture('pilot', inWindow(paintPilot)).setVisible(false);
    this.rim = picture('rim', paintRim).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.under = picture('underlight', paintUnderlight).setBlendMode(Phaser.BlendModes.ADD);
    this.halo = createGlow(scene, 0xffb865, WINDOW.x, WINDOW.y);
    this.glow = createGlow(scene, 0xff9c5c, 0, NOZZLE_Y + 10);
    hull.addAt(this.glow, 0);
    hull.add([this.window, this.pilot, this.rim, this.under, this.halo]);
  }

  setWindow(level: number): void {
    this.window.setAlpha(level);
    this.pilot.setAlpha(level);
    this.halo.setAlpha(level * 0.34);
  }

  setFlame(level: number): void {
    this.glow.setAlpha(level * 0.75);
    this.under.setAlpha(level * 0.85);
  }
}

/** Make a ship and put it into the scene. */
export function createShip(scene: Phaser.Scene, options: ShipOptions): Ship {
  return scene.add.existing(new Ship(scene, options));
}
