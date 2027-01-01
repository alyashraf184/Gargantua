import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { planetById } from '../../data/planets';
import { MESSAGES } from '../../data/story';
import { clamp01 } from '../../logic/ease';
import { glowAt } from '../../logic/opening';
import { hiddenFrom, LENS, seenFrom, WORLDS, type Look, type Place } from '../../logic/voyage';
import type { Rgb } from '../../logic/starColor';
import { marbleUniforms } from '../marble';
import { VOYAGE_GLSL } from './voyageGlsl';

/** Everything that changes from one frame to the next. */
export interface Shot {
  age: number;
  camera: Place;
  look: Look;
  /** The star behind the first planet. */
  sun: Place & { radius: number; light: number };
  /** How much light falls on the first planet, and on all others. 1 is normal. */
  home: number;
  day: number;
  stars: number;
  exposure: number;
  /** Goes from 1 to 0 right after the sunrise, when the light is too much for the camera. */
  flash: number;
  /** 1 is completely black. */
  black: number;
}

/** What a planet is like: stripes of clouds, how many clouds, and glowing cracks. */
const KINDS: Readonly<Record<string, readonly [stripes: number, clouds: number, cracks: number]>> = {
  twilight: [0, 0.5, 0],
  ice: [0, 0.15, 0],
  lava: [0, 0, 1],
  storm: [0.55, 0.9, 0],
  deep: [0, 0.35, 0],
  bare: [0, 0, 0],
  floes: [0, 0.6, 0],
  ash: [0, 0.35, 0.32],
  blue: [1, 0.7, 0],
};
/** The colors of the marbles on the map, a bit more like real stone. */
const GREYER = 0.3;
/** Real air is blue on the outside, whatever the ground looks like. */
const HOME_AIR: Rgb = [0.36, 0.56, 0.95];
/** No lamp is ever smaller than this, in pixels. So you can see a light even where you cannot see its planet. */
const LAMP = { smallest: 3, grows: 0.05, largest: 9 };

const stone = ([r, g, b]: readonly number[], dark = 1): number[] => {
  const grey = (r + g + b) / 3;
  return [r, g, b].map((part) => (part + (grey - part) * GREYER) * dark);
};

/** What never changes about the nine planets, in the order of the trip. */
function looksOfWorlds(): Record<string, number[]> {
  const looks = MESSAGES.map(({ planetId }) => {
    const planet = planetById(planetId);
    const { 'uBand[0]': bands, uAir } = marbleUniforms(planet) as { 'uBand[0]': number[]; uAir: number[] };
    return { bands, air: uAir, kind: KINDS[planet.terrain] };
  });
  return {
    'uLow[0]': looks.flatMap(({ bands }) => stone(bands.slice(0, 3), 0.8)),
    'uMid[0]': looks.flatMap(({ bands }) => stone(bands.slice(3, 6))),
    'uHigh[0]': looks.flatMap(({ bands }) => stone(bands.slice(6, 9), 0.95)),
    'uAir[0]': looks.flatMap(({ air }, index) => (index === 0 ? [...HOME_AIR] : air)),
    'uKind[0]': looks.flatMap(({ kind }, index) => [index * 1.73 + 0.4, ...kind]),
  };
}

/** All planets but the first are lit from behind and from the side, so that you see a bright edge and a dark side. */
const starOf = (index: number): Place => {
  const turn = index * 1.9 + 0.6;
  const [x, y, z] = [Math.cos(turn) * 0.9, Math.sin(turn) * 0.6, 0.1];
  const long = Math.hypot(x, y, z);
  return { x: x / long, y: y / long, z: z / long };
};

const turned = ({ x, y, z }: Place, { right, down }: Look): Place => {
  const [cr, sr, cd, sd] = [Math.cos(right), Math.sin(right), Math.cos(down), Math.sin(down)];
  const ahead = x * sr + z * cr;
  return { x: x * cr - z * sr, y: y * cd - ahead * sd, z: y * sd + ahead * cd };
};
const minus = (a: Place, b: Place): Place => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const unit = (a: Place): Place => {
  const long = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / long, y: a.y / long, z: a.z / long };
};

/** Nine planets, a star, and a sky, as a camera out there would see them. */
export class VoyageView {
  readonly shader: Phaser.GameObjects.Shader;
  shot!: Shot;
  /** How much of the star the first planet does not hide, from 0 to 1. */
  sunSeen = 1;
  /** Where the star is in the picture, and its radius. */
  sunAt = { x: 0, y: 0, radius: 1 };

  constructor(scene: Phaser.Scene) {
    this.shader = scene.add.shader(
      {
        name: 'Voyage',
        fragmentSource: VOYAGE_GLSL,
        initialUniforms: { uSize: [VIEW.width, VIEW.height], uLens: LENS, ...looksOfWorlds() },
        setupUniforms: (set: (name: string, value: unknown) => void) => this.setUp(set),
      },
      VIEW.width / 2,
      VIEW.height / 2,
      VIEW.width,
      VIEW.height,
    );
  }

  /** Call once per frame, before the picture is drawn. */
  show(shot: Shot): void {
    this.shot = shot;
    const { camera, look, sun } = shot;
    const place = seenFrom(camera, look, sun);
    this.sunAt = place ? { x: place.x, y: place.y, radius: sun.radius * place.scale } : { x: -9999, y: -9999, radius: 1 };
    this.sunSeen = place ? this.freeShareOf(sun) : 0;
  }

  /** The first planet may stand in front of the star. */
  private freeShareOf(sun: Shot['sun']): number {
    const { camera } = this.shot;
    const [home] = WORLDS;
    const [toSun, toHome] = [minus(sun, camera), minus(home, camera)];
    const [far, near] = [Math.hypot(toSun.x, toSun.y, toSun.z), Math.hypot(toHome.x, toHome.y, toHome.z)];
    const [a, b] = [unit(toSun), unit(toHome)];
    const apart = Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
    const [edge, half] = [Math.asin(Math.min(1, home.radius / near)), Math.asin(Math.min(1, sun.radius / far))];
    return clamp01((apart - edge + half) / (2 * half));
  }

  private setUp(set: (name: string, value: unknown) => void): void {
    const { age, camera, look, sun, home, day, stars, exposure, flash, black } = this.shot;
    const fromHere = (place: Place): Place => turned(minus(place, camera), look);
    set('uTime', age);
    set('uTurned', [look.right * LENS, look.down * LENS]);
    set('uStars', stars);
    set('uExposure', exposure);
    set('uBlack', black);
    set('uWorld[0]', WORLDS.flatMap((world) => {
      const { x, y, z } = fromHere(world);
      return [x, y, z, world.radius];
    }));
    set('uLight[0]', WORLDS.flatMap((world, index) => {
      const { x, y, z } = turned(index === 0 ? unit(minus(sun, world)) : starOf(index), look);
      return [x, y, z, index === 0 ? home : day];
    }));
    const isHidden = hiddenFrom(camera, look);
    set('uLamp[0]', WORLDS.flatMap((world, index) => {
      const place = seenFrom(camera, look, world.lamp);
      const glow = glowAt(index, age);
      if (!place || glow <= 0.001 || isHidden(place, world.z)) return [0, 0, 1, 0];
      // A lamp on the other side of its planet cannot be seen.
      const [outward, toCamera] = [unit(minus(world.lamp, world)), unit(minus(camera, world.lamp))];
      const facing = clamp01((outward.x * toCamera.x + outward.y * toCamera.y + outward.z * toCamera.z) * 6 + 0.4);
      const size = Math.min(LAMP.largest, Math.max(LAMP.smallest, world.radius * LAMP.grows * place.scale));
      return [place.x, place.y, size, glow * facing];
    }));
    set('uSun', [this.sunAt.x, this.sunAt.y, this.sunAt.radius]);
    // Even a thin piece of the star blinds the camera. And its light comes from the piece that you can see.
    const { x, y, radius } = this.sunAt;
    set('uSunLight', [sun.light, sun.light * this.sunSeen ** 0.45 * (1 + 1.5 * flash)]);
    set('uGlare', [x, y - radius * (1 - this.sunSeen), radius * (0.45 + 0.55 * this.sunSeen)]);
  }
}
