import Phaser from 'phaser';
import { createGlow } from '../../art/glow';
import { VIEW } from '../../config/tuning';
import { systemOf } from '../../data/planets';
import type { Planet } from '../../data/types';
import { ramp } from '../../logic/ease';
import { starColor } from '../../logic/starColor';
import { AHEAD, bendAt, lightAt, passingSuns, planetAt, shakeAt, shipAt, streakOf, WARP, WARP_LENS, warpDepth, warpSpeed, type WarpEnd } from '../../logic/warp';
import { addShipFromBehind, forgetShip, SHIP_UNIT } from '../opening/passingShip';
import { photoLook } from '../photoPlanet';
import { SKY_NEAR } from '../skyColors';
import { WARP_PROGRAM } from './warmUp';

/** The suns on the way have any color that a sun can have. In kelvin: a cool one is red, and a hot one is blue. */
const SUNS_ON_THE_WAY = [3300, 9200, 5600];
/** Real suns are almost white. From so close, the glow around them has much more color. */
const glowOf = (kelvin: number): number[] => starColor(kelvin).map((part) => part ** 2.1);
/** Where the light on the planet comes from: from the left, from above, and from behind the camera. */
const LIGHT = ((x: number, y: number, z: number) => [x, y, z].map((part) => part / Math.hypot(x, y, z)))(-0.76, -0.42, -0.36);
/** The blue and violet of the tunnel. The planet at its end adds its own color. */
const DEEP = [0.17, 0.2, 0.62];

/** The whole flight as one picture. Show any moment of it, in any order. */
export class WarpView {
  private readonly ship: Phaser.GameObjects.Image;
  private readonly fire: Phaser.GameObjects.Image;
  private readonly trail: Phaser.GameObjects.Graphics;
  private age = 0;
  /** No two flights go past the same stars. */
  private readonly begins: number;
  private shake = { x: 0, y: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    planet: Planet,
    private readonly end: WarpEnd,
    private readonly isStill: boolean,
  ) {
    this.begins = planet.visitOrder * 211;
    const { low, mid, high, air, kind } = photoLook(planet, planet.visitOrder * 1.73 + 0.4);
    const { seam } = SKY_NEAR[planet.terrain];
    const suns = [...SUNS_ON_THE_WAY.map((_, i) => SUNS_ON_THE_WAY[(i + planet.visitOrder) % SUNS_ON_THE_WAY.length]), systemOf(planet).starTemperatureK.value].map(glowOf);
    scene.add.shader(
      {
        ...WARP_PROGRAM,
        initialUniforms: {
          uSize: [VIEW.width, VIEW.height],
          uLens: WARP_LENS,
          uTintA: DEEP,
          uTintB: seam.map((part) => part * 0.62),
          'uSunColor[0]': suns.flatMap((color) => [...color]),
          uLow: low,
          uMid: mid,
          uHigh: high,
          uAir: air,
          uKind: kind,
          uLight: LIGHT,
        },
        setupUniforms: (set: (name: string, value: unknown) => void) => this.setUp(set),
      },
      VIEW.width / 2,
      VIEW.height / 2,
      VIEW.width,
      VIEW.height,
    );
    this.trail = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.ship = addShipFromBehind(scene);
    this.fire = scene.add.existing(createGlow(scene, 0xffb070));
    this.show(0);
  }

  /** @param age seconds since the flight has begun */
  show(age: number): void {
    this.age = age;
    const strong = this.isStill ? 0 : shakeAt(age);
    // Two slow waves and a quick one. So it trembles, and never looks like noise.
    this.shake = {
      x: strong * (Math.sin(age * 41) * 0.5 + Math.sin(age * 67 + 1) * 0.35 + Math.sin(age * 17) * 0.4),
      y: strong * (Math.sin(age * 47 + 2) * 0.5 + Math.sin(age * 73) * 0.35 + Math.sin(age * 19 + 1) * 0.4),
    };
    this.drawShip();
  }

  dispose(): void {
    forgetShip(this.scene);
  }

  private drawShip(): void {
    const { age, shake, isStill } = this;
    const { x, y, radius, roll, fire, light } = shipAt(age, this.end);
    // The ship trembles a little less than the camera.
    const at = { x: x + shake.x * 0.6, y: y + shake.y * 0.6 };
    const flicker = isStill ? 1 : 1 + Math.sin(age * 43) * 0.04 + Math.sin(age * 71) * 0.04;
    this.ship.setPosition(at.x, at.y).setScale(radius * SHIP_UNIT).setRotation(roll).setAlpha(light);
    const bloom = Math.max(radius * 2.2, 15) * (0.6 + 0.55 * fire) * flicker;
    this.fire.setPosition(at.x, at.y).setDisplaySize(bloom, bloom).setAlpha(Math.min(1, 0.35 + 0.42 * fire) * light);
    this.drawTrail();
  }

  /**
   * In the moment of the jump, the ship is drawn out into lines of light. Each line begins at the
   * edge of the hull, and the ends of all of them race after the ship.
   */
  private drawTrail(): void {
    const { trail, age, shake, end } = this;
    const since = age - WARP.jump;
    trail.clear();
    if (this.isStill || since <= 0 || since > TRAIL.seconds) return;
    const t = since / TRAIL.seconds;
    const from = shipAt(WARP.jump, end);
    const head = shipAt(age, end);
    const tail = shipAt(WARP.jump + Math.max(0, since - TRAIL.long), end);
    const light = (1 - t) ** 1.4;
    for (let i = 0; i < TRAIL.lines; i++) {
      const turn = (i / TRAIL.lines) * Math.PI * 2 + from.roll;
      const inner = i % 3 === 0 ? 0.4 : 1;
      const [cos, sin] = [Math.cos(turn) * inner, Math.sin(turn) * inner];
      const a = { x: tail.x + cos * tail.radius + shake.x, y: tail.y + sin * tail.radius + shake.y };
      const b = { x: head.x + cos * head.radius + shake.x, y: head.y + sin * head.radius + shake.y };
      const color = inner < 1 ? 0xffc890 : 0xcfe4ff;
      for (const [width, alpha] of [[9, 0.07], [3.4, 0.22], [1.3, 0.8]] as const) {
        trail.lineStyle(width, color, alpha * light);
        trail.lineBetween(a.x, a.y, b.x, b.y);
      }
    }
    // The fire of the engine is the longest line of all.
    for (const [width, alpha] of [[46, 0.05], [22, 0.12], [7, 0.5]] as const) {
      trail.lineStyle(width * (1 - 0.7 * t), 0xffd9a8, alpha * light);
      trail.lineBetween(tail.x + shake.x, tail.y + shake.y, head.x + shake.x, head.y + shake.y);
    }
  }

  private setUp(set: (name: string, value: unknown) => void): void {
    const { age, end, isStill, shake } = this;
    const { core, tunnel, sky, flash, ring, bubble } = lightAt(age);
    const speed = warpSpeed(age);
    const planet = planetAt(age, end);
    set('uTime', age);
    set('uAhead', [AHEAD.x + shake.x, AHEAD.y + shake.y]);
    set('uRoll', isStill ? 0 : speed * 0.16 * Math.sin(age * 0.9 - 1.2));
    const bend = bendAt(age);
    set('uBend', [bend.x, bend.y]);
    set('uPop', 1 + 0.9 * ramp(age, WARP.exit, WARP.exit + 0.35));
    set('uDepth', this.begins + warpDepth(age));
    set('uStreak', streakOf(age));
    set('uSpeed', speed);
    set('uSky', sky);
    set('uCore', core);
    set('uTunnel', tunnel);
    set('uFlash', isStill ? 0 : flash);
    set('uRing', [ring.radius, isStill ? 0 : ring.light]);
    set('uBubble', bubble);
    set('uSun[0]', passingSuns(age, end).flatMap(({ x, y, radius, light }) => [x + shake.x, y + shake.y, radius, light]));
    set('uPlanet', [planet.x + shake.x, planet.y + shake.y, planet.radius, planet.light]);
  }
}

/** The lines of light behind the ship: how many there are, and how long they can be seen. */
const TRAIL = { lines: 21, seconds: 0.5, long: 0.15 };
