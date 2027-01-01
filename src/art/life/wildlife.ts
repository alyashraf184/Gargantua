import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Planet } from '../../data/types';
import { Flock, Peeker, Runner, School, Shadow, type Critter, type Peep, type Visitor } from '../../logic/life/critters';
import { openGround, type OpenGround } from '../../logic/life/openGround';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';
import { keepBright } from '../selfLit';
import {
  bird,
  fish,
  pebble,
  peeker,
  PEEKER_EYES,
  puff,
  pupils,
  type CritterColors,
  type PeekerKind,
  type Sprite,
} from './critterPictures';

/** Who lives on a planet. Everybody is harmless, and everybody is made up. */
interface Residents {
  /** Groups of birds, and how many sit together. */
  flocks?: { groups: number; size: readonly [number, number]; colors: CritterColors };
  /** They live in the water, or in thick air. */
  schools?: { places: readonly { x: number; y: number }[]; size: number; colors: CritterColors; look: 'fish' | 'birds'; glow?: number };
  peekers?: { groups: number; size: readonly [number, number]; colors: CritterColors; kind: PeekerKind; isWet?: true; glow?: number };
  shadows?: { count: number; colors: CritterColors };
  runners?: { count: number; colors: CritterColors };
}

const RESIDENTS: Readonly<Record<Planet['terrain'], Residents>> = {
  // Birds the color of the sunset, and somebody in the sand.
  twilight: {
    flocks: { groups: 5, size: [4, 7], colors: { edge: '#2a1026', body: '#7c3548', light: '#ffb27a', accent: '#5a2340', tip: '#ffd9a8' } },
    peekers: { groups: 4, size: [1, 2], kind: 'crest', colors: { edge: '#2a1026', body: '#8d4437', light: '#e8a878', accent: '#5a2340', tip: '#ffcf8a' } },
  },
  // Snowballs that are not snowballs.
  ice: {
    shadows: { count: 7, colors: { edge: '#2b3f74', body: '#a9c4ea', light: '#ffffff', accent: '#ff9fb0', tip: '#7f9fd8' } },
  },
  storm: {
    flocks: { groups: 6, size: [3, 6], colors: { edge: '#0c2a30', body: '#2f7f74', light: '#c8f2dc', accent: '#5c5a8a', tip: '#ffd9a0' } },
  },
  // In the dark of the ocean, a small light goes a long way.
  deep: {
    schools: {
      places: [{ x: 2350, y: 1010 }, { x: 3300, y: 1120 }, { x: 4500, y: 1090 }],
      size: 13,
      look: 'fish',
      glow: 0x8ff6e6,
      colors: { edge: '#0b2a44', body: '#2f7f96', light: '#d8fff6', accent: '#6a62a8', tip: '#bdfff2' },
    },
    peekers: {
      groups: 4,
      size: [3, 5],
      kind: 'eel',
      isWet: true,
      glow: 0x9fd8ff,
      colors: { edge: '#0b2a44', body: '#3f6fa0', light: '#d3e8ff', accent: '#ffb0a0', tip: '#ffffff' },
    },
  },
  // Watch your step. Some of these stones have eyes.
  bare: {
    runners: { count: 9, colors: { edge: '#2a1418', body: '#8a4a38', light: '#e8c4a0', accent: '#5c2a26', tip: '#c98a64' } },
  },
  lava: {
    peekers: { groups: 6, size: [1, 2], kind: 'flame', glow: 0xff8a3c, colors: { edge: '#3a0f0c', body: '#a82a14', light: '#ff9a3c', accent: '#5c1f1f', tip: '#fff0b0' } },
  },
  floes: {
    flocks: { groups: 6, size: [3, 6], colors: { edge: '#123a4c', body: '#d9f0ee', light: '#ffffff', accent: '#1f6f7c', tip: '#ff9c86' } },
  },
  ash: {
    peekers: { groups: 5, size: [1, 3], kind: 'mouse', colors: { edge: '#241d2c', body: '#6a5f70', light: '#c4b8bc', accent: '#e8a08c', tip: '#f0c552' } },
    runners: { count: 4, colors: { edge: '#241d2c', body: '#4c4354', light: '#a898a4', accent: '#b0613a', tip: '#f0c552' } },
  },
  // Up here, nobody sits. They swim through the thick air, like fish.
  blue: {
    schools: {
      places: [{ x: 1500, y: 760 }, { x: 2900, y: 620 }, { x: 4300, y: 820 }, { x: 5600, y: 640 }],
      size: 9,
      look: 'birds',
      colors: { edge: '#0b1c52', body: '#cfe8ff', light: '#ffffff', accent: '#3f86d8', tip: '#ffd08a' },
    },
  },
};

/** Whoever is farther outside of the picture than this does not move. */
const AWAKE = 900;
/** Two groups are at least this far apart. */
const APART = 420;

interface Actor {
  critter: Critter;
  /** Somewhere around here. */
  x(): number;
  draw(time: number): void;
  parts: readonly Phaser.GameObjects.Image[];
}

export class Wildlife implements Living {
  private readonly actors: Actor[] = [];
  private readonly random: Random;

  /**
   * @param busy places that have to stay free, such as machines
   * @param onPeep somebody made a small sound
   */
  constructor(
    private readonly kit: ArtKit,
    busy: readonly number[],
    private readonly onPeep: (peep: Peep, x: number) => void,
  ) {
    const { planet, terrain } = kit;
    this.random = new Random(`${planet.id} wildlife`);
    const { flocks, schools, peekers, shadows, runners } = RESIDENTS[planet.terrain];
    const dry = openGround(planet, terrain, busy);
    const wet = openGround(planet, terrain, busy, true);
    if (flocks) {
      for (const x of this.places(dry, flocks.groups)) this.addFlock(x, this.count(flocks.size), dry, flocks.colors);
    }
    if (schools) for (const place of schools.places) this.addSchool(place, schools);
    if (peekers) {
      const ground = peekers.isWet ? wet : dry;
      for (const x of this.places(ground, peekers.groups)) this.addPeekers(x, this.count(peekers.size), ground, peekers);
    }
    if (shadows) for (const x of this.places(dry, shadows.count, 260)) this.addShadow(x, dry, shadows.colors);
    if (runners) for (const x of this.places(dry, runners.count, 240)) this.addRunner(x, dry, runners.colors);
  }

  update({ seconds, time, scrollX, back, explorer, fright }: Moment): void {
    const isStill = this.kit.isStill();
    const { x, y, vx = 0, facing = 1 } = explorer;
    const visitor: Visitor = { x, y, vx, facing, isAtTea: explorer.isAtTea };
    const room = AWAKE + (VIEW.width / 2) * back;
    for (const { critter, x: placeOf, draw, parts } of this.actors) {
      const at = placeOf();
      const isNear = at > scrollX - room && at < scrollX + VIEW.width + room;
      if (!isNear) {
        for (const part of parts) part.setVisible(false);
        continue;
      }
      // With less motion, they sit where they are, or stay in their holes.
      const peep = isStill ? undefined : critter.step(Math.min(seconds, 0.05), visitor, fright);
      if (peep) this.onPeep(peep, at);
      draw(time);
    }
  }

  private count([least, most]: readonly [number, number]): number {
    return Math.round(this.random.between(least, most));
  }

  /** Free places, as far apart as possible, spread over the whole world. */
  private places(ground: OpenGround, count: number, apart = APART): number[] {
    const found: number[] = [];
    const { width } = this.kit.terrain;
    // One in every part of the world first, so that no region stays empty.
    for (let i = 0; i < count; i++) {
      for (let tries = 0; tries < 40; tries++) {
        const x = ((i + this.random.next()) / count) * width;
        if (!ground.isOpen(x) || found.some((it) => Math.abs(it - x) < apart)) continue;
        found.push(x);
        break;
      }
    }
    return found;
  }

  private picture({ width, height, paint }: Sprite): string {
    return this.kit.pictures.paint(width, height, paint);
  }

  private image({ origin }: Sprite, name: string, depth: number): Phaser.GameObjects.Image {
    return this.kit.stage.addPainted(this.kit.scene.add.image(0, 0, name).setOrigin(...origin), depth);
  }

  private addFlock(x: number, count: number, ground: OpenGround, colors: CritterColors): void {
    const flock = new Flock(x, count, ground, () => this.random.next());
    const poses = (['sits', 'up', 'middle', 'down'] as const).map((pose) => bird(colors, pose));
    const names = poses.map((pose) => this.picture(pose));
    const parts = flock.birds.map(() => this.image(poses[0], names[0], DEPTH.targets - 1));
    this.actors.push({
      critter: flock,
      x: () => flock.x,
      parts,
      draw: (time) =>
        flock.birds.forEach((it, i) => {
          const isSitting = it.mood === 'sitting' || it.mood === 'startled';
          const pose = isSitting ? 0 : [1, 2, 3, 2][Math.floor(it.beat * 4) % 4];
          // Now and then, one of them picks something up or looks around.
          const nod = isSitting ? Math.max(0, Math.sin(time * 0.9 + it.turn * 40) - 0.93) * 5 : 0;
          const size = 0.62 + it.turn * 0.16;
          parts[i]
            .setTexture(names[pose])
            .setVisible(true)
            .setPosition(it.x, it.y + (isSitting ? 1.5 : 0))
            .setScale(it.facing * size, size)
            .setRotation((isSitting ? nod : Math.max(-0.5, Math.min(0.5, it.vy / 420))) * it.facing);
        }),
    });
  }

  private addSchool(
    place: { x: number; y: number },
    { size, look, colors, glow }: NonNullable<Residents['schools']>,
  ): void {
    const { terrain, stage, scene } = this.kit;
    const room = {
      top: terrain.sky ? terrain.sky.top + 60 : (terrain.sea ?? 0) + 46,
      bottom: (x: number) => (terrain.sky ? terrain.sky.hot - 40 : terrain.floorY(x) - 34),
    };
    const y = Math.min(place.y, room.bottom(place.x) - 30);
    // A place in the water can turn out to be ice or an island. Then nobody lives there.
    if (y < room.top) return;
    const school = new School({ x: place.x, y }, size, room, () => this.random.next());
    const poses =
      look === 'fish' ? [-1, 0, 1, 0].map((swing) => fish(colors, swing)) : (['up', 'middle', 'down', 'middle'] as const).map((it) => bird(colors, it));
    const names = poses.map((pose) => this.picture(pose));
    const depth = glow === undefined ? DEPTH.targets - 1 : DEPTH.glowing;
    const lights = glow === undefined ? [] : school.fish.map(() => stage.addPainted(createGlow(scene, glow).setDisplaySize(46, 46).setAlpha(0.32), depth));
    const bodies = school.fish.map(() => {
      const body = this.image(poses[0], names[0], depth);
      return glow === undefined ? body : keepBright(body);
    });
    const parts = [...lights, ...bodies];
    this.actors.push({
      critter: school,
      x: () => place.x,
      parts,
      draw: () =>
        school.fish.forEach((it, i) => {
          const facing = it.vx < 0 ? -1 : 1;
          const own = (look === 'fish' ? 0.62 : 0.56) + it.turn * 0.24;
          bodies[i]
            .setTexture(names[Math.floor(it.beat * 4) % 4])
            .setVisible(true)
            .setPosition(it.x, it.y)
            .setScale(facing * own, own)
            .setRotation(Math.max(-0.6, Math.min(0.6, Math.atan2(it.vy, Math.abs(it.vx) + 30))) * facing);
          lights[i]?.setVisible(true).setPosition(it.x, it.y);
        }),
    });
  }

  private addPeekers(x: number, count: number, ground: OpenGround, { colors, kind, glow }: NonNullable<Residents['peekers']>): void {
    const { stage, scene } = this.kit;
    const look = peeker(colors, kind);
    const eyes = pupils(kind);
    const [name, eyesName] = [this.picture(look), this.picture(eyes)];
    const spots: number[] = [];
    for (let away = 0; spots.length < count && away < 150; away += 6) {
      const at = x + (spots.length % 2 ? -away : away);
      if (ground.isOpen(at) && spots.every((it) => Math.abs(it - at) > 30)) spots.push(at);
    }
    for (const at of spots) {
      const it = new Peeker(at, ground, () => this.random.next());
      // Behind the edge of the ground, so that it really comes out of it.
      const depth = DEPTH.land - 2;
      const size = 0.66 + this.random.next() * 0.2;
      const light = glow === undefined ? undefined : stage.addPainted(createGlow(scene, glow), depth);
      const body = this.image(look, name, depth);
      const pupil = this.image(eyes, eyesName, depth + 1);
      if (glow !== undefined) {
        keepBright(body);
        keepBright(pupil);
      }
      const phase = this.random.next() * 9;
      this.actors.push({
        critter: it,
        x: () => at,
        parts: light ? [light, body, pupil] : [body, pupil],
        draw: (time) => {
          const isOut = it.up > 0.03;
          const sway = Math.sin(time * 1.7 + phase) * (kind === 'eel' ? 0.11 : 0.03) * it.up;
          const feet = it.y + 5 + (1 - it.up) * look.height * size;
          body.setVisible(isOut).setPosition(at, feet).setScale(size).setRotation(sway);
          const eyeHeight = (look.height - PEEKER_EYES[kind].y) * size;
          pupil
            .setVisible(isOut)
            .setPosition(at + Math.sin(sway) * eyeHeight + it.look * 1.5 * size, feet - eyeHeight * Math.cos(sway))
            .setScale(size, it.isBlinking ? 0.1 : size)
            .setRotation(sway);
          light?.setVisible(isOut).setPosition(at, feet - eyeHeight).setDisplaySize(74, 74).setAlpha(0.42 * it.up);
        },
      });
    }
  }

  private addShadow(x: number, ground: OpenGround, colors: CritterColors): void {
    const it = new Shadow(x, ground, () => this.random.next());
    const [open, hiding] = [puff(colors, false), puff(colors, true)];
    const names = [this.picture(open), this.picture(hiding)];
    const body = this.image(open, names[0], DEPTH.onLand + 3);
    const size = 0.62 + this.random.next() * 0.22;
    let seen = 0;
    this.actors.push({
      critter: it,
      x: () => it.x,
      parts: [body],
      draw: () => {
        const isHiding = it.mood === 'frozen';
        // It pulls its face in quickly, with a small shiver.
        seen = isHiding ? Math.min(1, seen + 0.12) : 0;
        const squash = it.mood === 'hopping' ? 1 + Math.sin(it.hop * Math.PI) * 0.12 : isHiding ? 1 - Math.sin(seen * Math.PI) * 0.16 : 1;
        body
          .setTexture(names[isHiding ? 1 : 0])
          .setVisible(true)
          .setPosition(it.x, it.y - it.height + 1)
          .setScale(it.facing * size * (2 - squash), size * squash);
      },
    });
  }

  private addRunner(x: number, ground: OpenGround, colors: CritterColors): void {
    const it = new Runner(x, ground, () => this.random.next());
    const poses = (['pebble', 'left', 'right'] as const).map((pose) => pebble(colors, pose));
    const names = poses.map((pose) => this.picture(pose));
    const body = this.image(poses[0], names[0], DEPTH.onLand + 3);
    const size = 0.6 + this.random.next() * 0.3;
    this.actors.push({
      critter: it,
      x: () => it.x,
      parts: [body],
      draw: () => {
        const isUp = it.stands > 0.45;
        const bob = it.isRunning ? Math.abs(Math.sin(it.stride * Math.PI * 2)) * 1.6 : 0;
        body
          .setTexture(names[isUp ? (it.stride < 0.5 ? 1 : 2) : 0])
          .setVisible(true)
          .setPosition(it.x, it.y + 2 - bob)
          .setScale(it.facing * size, size);
      },
    });
  }
}
