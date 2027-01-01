import Phaser from 'phaser';
import { Actor, type Role } from '../art/actors';
import { Agate, type AgateLook } from '../art/agate';
import { drawAstronaut, type AstronautColors, type Pose } from '../art/astronaut';
import { css, rgb } from '../art/color';
import { fieldBelow, type Outline, type Point } from '../art/field';
import { createGlow } from '../art/glow';
import type { Moment } from '../art/kit';
import { Pictures } from '../art/pictures';
import { scarfInWind } from '../art/scarfWave';
import { createShip, RESTING_LEGS, type Ship } from '../art/ship';
import { ShootingStars } from '../art/shootingStars';
import { Star } from '../art/star';
import { STAR_LOOKS } from '../art/starLooks';
import { VIEW } from '../config/tuning';
import { clamp01, ramp } from '../logic/ease';
import { addDeepField, DeepFieldView } from '../space/deepField';

/**
 * The picture behind the title: someone small on a quiet hill, watching a red star come up.
 * On a new journey, that someone is alone. For every planet whose machine works again, a
 * friend from there comes and sits down, too.
 *
 * The picture follows the mouse a little, and nearly everything in it can be touched.
 */

const STAR = { x: 1010, y: 596, radius: 76 };
const EXPLORER = { x: 262, size: 1.15 };
/** Whoever has found Lima never sits here alone again. */
const LIMA = { x: 334, size: 1.15 };
const SHIP = { x: 118, scale: 0.86 };
/** Which part of the endless sky is above the hill, and how fast it drifts. */
const SKY = { x: 2600, y: 2400, drift: 2.4 };
/** How far each layer follows the mouse, in pixels. The closer it is, the more it moves. */
const FOLLOWS = { sky: 3, star: 7, ridge: 13, hill: 26 };
/** The land is painted a bit wider than the picture, because it moves. */
const SPARE = 44;

const LIGHT: AgateLook['light'] = { color: '#ff9a5c', x: 0.93, y: -0.36, strength: 0.95 };

const HILL: AgateLook = {
  seed: 'title hill',
  layers: ['#43203a', '#7c3f48', '#2c1530', '#a85a4a', '#552a42', '#33183a', '#8d4a4a'],
  thickness: [3, 22],
  seam: '#ffc38f',
  seamGlow: 0.2,
  crust: '#a9604f',
  crustDepth: 5,
  rim: 8,
  crumble: 0,
  deep: '#0b0713',
  deepAt: 170,
  waves: { height: 34, width: 300 },
  eyes: { every: 420, radius: 60, rings: 130 },
  light: LIGHT,
};

const FAR_RIDGE: AgateLook = {
  ...HILL,
  seed: 'title ridge',
  layers: ['#6b2f40', '#8a414a', '#54263c'],
  thickness: [4, 14],
  crustDepth: 3,
  rim: 5,
  deep: '#2a1228',
  deepAt: 110,
  waves: { height: 12, width: 240 },
  eyes: undefined,
};

/** A soft hill: high near the explorer, low where the star comes up. */
function hillY(x: number): number {
  const hill = Math.exp(-(((x - 240) / 330) ** 2));
  return 700 - 108 * hill - 10 * Math.sin(x / 170) - 4 * Math.sin(x / 47 + 1);
}

function ridgeY(x: number): number {
  return 640 - 16 * Math.sin(x / 210 + 0.6) - 7 * Math.sin(x / 73) - 22 * Math.exp(-(((x - 640) / 260) ** 2));
}

const DEPTHS = { star: 2, farFriends: 3, ridge: 4, nearRidge: 5, hill: 8, near: 9, explorer: 10, air: 12 };

type Layer = 'sky' | 'ridge' | 'hill';

/** Who comes from which planet, and where they sit. The land below them is known by its layer. */
const FRIENDS: Readonly<Record<string, readonly (Omit<Role, 'y'> & { y?: number; layer: Layer })[]>> = {
  'trappist-1e': [
    { who: 'crawler', x: 398, size: 0.8, facing: -1, depth: DEPTHS.near, layer: 'hill' },
    { who: 'moth', x: 316, y: 492, size: 0.6, depth: DEPTHS.air, layer: 'hill' },
  ],
  'trappist-1h': [{ who: 'turtle', x: 806, size: 0.42, facing: 1, depth: DEPTHS.nearRidge, layer: 'ridge' }],
  'trappist-1g': [{ who: 'tumbler', x: 196, size: 0.78, facing: 1, depth: DEPTHS.near, layer: 'hill' }],
  'trappist-1f': [{ who: 'lantern', x: 486, y: 560, size: 0.7, range: 34, depth: DEPTHS.air, layer: 'hill' }],
  'trappist-1b': [{ who: 'parasol', x: 1170, size: 0.52, range: 46, depth: DEPTHS.farFriends, layer: 'ridge' }],
  '55-cancri-e': [{ who: 'worm', x: 914, size: 0.4, facing: 1, mood: 'waiting', tempo: 0.6, depth: DEPTHS.ridge - 0.5, layer: 'ridge' }],
  'lhs-1140-b': [{ who: 'ray', x: 0, y: 372, size: 0.4, facing: 1, tempo: 1, depth: DEPTHS.star - 1, layer: 'sky' }],
  'lp-791-18-d': [{ who: 'ram', x: 702, size: 0.36, facing: 1, depth: DEPTHS.nearRidge, layer: 'ridge' }],
  'hd-189733-b': [{ who: 'eel', x: 1130, y: 236, size: 0.34, facing: -1, tempo: 0.8, mood: 'asleep', depth: DEPTHS.star - 1, layer: 'sky' }],
};
/** The ray crosses the whole sky. Then it needs a while until it comes back. */
const RAY = { from: -220, to: 1500, seconds: 74 };
/** They come one after the other, so that nobody has to wait for the picture. */
const FRIEND_EVERY = 0.16;

/** The explorer is painted at twice its size, to keep it sharp. */
const FIGURE = { scale: 2, width: 120, height: 104, feetX: 60, feetY: 92 };
/** After so many quiet seconds, the explorer sits down. */
const SITS_AFTER = 14;
const CHEER_SECONDS = 1.3;
const HOP = 24;
/** The start of a journey: into the ship, engine on, and up. In seconds. */
const LAUNCH = { boards: 0.42, burns: 0.62, all: 1.5, pull: 1500 };

/** What somebody touched in the picture. The scene decides how that sounds. */
export type Touched = 'explorer' | 'ship' | 'star' | 'friend' | 'sky';

export class TitlePicture {
  private readonly pictures: Pictures;
  private readonly sky = new DeepFieldView();
  private readonly figure: Phaser.Textures.CanvasTexture;
  private readonly figureImage: Phaser.GameObjects.Image;
  private readonly lima: { figure: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image; suit: AstronautColors } | undefined;
  private readonly star: Star;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly flare: Phaser.GameObjects.Image;
  private readonly ship: Ship;
  private readonly lands: { image: Phaser.GameObjects.Image; follows: number }[] = [];
  private readonly shooting: ShootingStars;
  private readonly friends: { actor: Actor; layer: Layer }[] = [];
  /** Who has not arrived yet. */
  private readonly invited: { role: Role; layer: Layer }[] = [];
  private untilFriend = 0.9;
  private elapsed = 0;
  /** Where the mouse is, from -1 to 1 in both directions, and where the view has followed it. */
  private readonly mouse = { x: 0, y: 0 };
  private readonly view = { x: 0, y: 0 };
  private sinceTouch = 0;
  private cheeredFor = Infinity;
  private flaredFor = Infinity;
  private puffedFor = Infinity;
  private rest = 0;
  private facing: -1 | 1 = 1;
  /** Seconds since the start, once the journey begins. */
  private launchedFor: number | undefined;

  /**
   * @param homes the planets whose friends may come, by their id
   * @param lima what Lima wears, if somebody has found her
   */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly isStill: () => boolean,
    private readonly suit: () => AstronautColors,
    homes: readonly string[],
    lima?: AstronautColors,
  ) {
    this.pictures = new Pictures(scene);
    Object.assign(this.sky.scroll, { x: SKY.x, y: SKY.y });
    addDeepField(scene, this.sky);
    this.shooting = new ShootingStars(scene, { x: 80, y: 30, width: 1120, height: 260 }, [5, 13], isStill, 1);
    this.glow = this.addSunrise();
    this.star = new Star(scene, { ...STAR_LOOKS.twilight, radius: STAR.radius }, isStill);
    this.star.shape.setDepth(DEPTHS.star);
    this.flare = scene.add.existing(createGlow(scene, 0xffb070)).setDepth(DEPTHS.star).setAlpha(0);
    this.addLand(FAR_RIDGE, ridgeY, DEPTHS.ridge, FOLLOWS.ridge);
    this.addLand(HILL, hillY, DEPTHS.hill, FOLLOWS.hill);
    this.ship = createShip(scene, { style: 'painted', calm: isStill }).setScale(SHIP.scale).setStarlight(0xff9a5c, 'right');
    this.ship.setDepth(DEPTHS.near);
    const { scale, width, height, feetX, feetY } = FIGURE;
    this.figure = this.pictures.canvas(width * scale, height * scale);
    this.figureImage = scene.add.image(0, 0, this.figure.key).setOrigin(feetX / width, feetY / height).setDepth(DEPTHS.explorer);
    if (lima) {
      const figure = this.pictures.canvas(width * scale, height * scale);
      const image = scene.add.image(0, 0, figure.key).setOrigin(feetX / width, feetY / height).setDepth(DEPTHS.explorer);
      this.lima = { figure, image, suit: lima };
    }
    for (const home of homes) {
      for (const { layer, y, ...role } of FRIENDS[home] ?? []) {
        const ground = layer === 'ridge' ? ridgeY(role.x) + 3 : hillY(role.x) + 2;
        this.invited.push({ layer, role: { ...role, y: y ?? ground } });
      }
    }
    this.update(0);
  }

  /** @param x from the left edge of the picture, in our pixels. The same for `y` from the top. */
  lookAt(x: number, y: number): void {
    this.mouse.x = Phaser.Math.Clamp((x / VIEW.width) * 2 - 1, -1, 1);
    this.mouse.y = Phaser.Math.Clamp((y / VIEW.height) * 2 - 1, -1, 1);
    // The explorer looks where you look, but the sunrise is always worth it.
    this.facing = x < EXPLORER.x - 40 && y > 380 ? -1 : 1;
    this.sinceTouch = 0;
  }

  /** Somebody clicked on the picture. @returns what was there */
  touch(x: number, y: number): Touched {
    this.sinceTouch = 0;
    const isAt = (spot: Point, radius: number): boolean => Math.hypot(spot.x - x, spot.y - y) < radius;
    const { figureImage: figure, ship } = this;
    const { image: lima } = this.lima ?? {};
    if (isAt({ x: figure.x, y: figure.y - 26 }, 38) || (lima && isAt({ x: lima.x, y: lima.y - 22 }, 34))) {
      this.cheeredFor = 0;
      return 'explorer';
    }
    const friend = this.friends
      .map(({ actor }) => ({ actor, away: actor.distanceTo(x, y) }))
      .sort((a, b) => a.away - b.away)[0];
    if (friend && friend.away < 16) {
      friend.actor.startle();
      return 'friend';
    }
    if (isAt({ x: ship.x, y: ship.y - 48 }, 58)) {
      this.puffedFor = 0;
      return 'ship';
    }
    if (isAt(this.star.shape, STAR.radius + 6)) {
      this.flaredFor = 0;
      return 'star';
    }
    this.shooting.wish({ x, y });
    return 'sky';
  }

  /** Into the ship and off to the stars. */
  launch(): Promise<void> {
    if (this.isStill()) return Promise.resolve();
    this.launchedFor = 0;
    return new Promise((done) => this.scene.time.delayedCall(LAUNCH.all * 1000, done));
  }

  /** Call every frame. */
  update(seconds: number): void {
    const isStill = this.isStill();
    this.sky.twinkle = isStill ? 0 : 1;
    if (!isStill) {
      this.elapsed += seconds;
      this.sky.scroll.x += SKY.drift * seconds;
    }
    this.sinceTouch += seconds;
    this.cheeredFor += seconds;
    this.flaredFor += seconds;
    this.puffedFor += seconds;
    if (this.launchedFor !== undefined) this.launchedFor += seconds;
    this.followMouse(seconds, isStill);
    this.inviteFriends(seconds);
    this.drawStar();
    this.moveShip();
    this.drawExplorer(seconds, isStill);
    this.drawLima(seconds);
    this.shooting.update(seconds);
    this.moveFriends(seconds);
  }

  private followMouse(seconds: number, isStill: boolean): void {
    const { view, mouse } = this;
    const share = 1 - Math.exp(-3.2 * seconds);
    // Without a mouse, the picture breathes a little by itself.
    const drift = { x: Math.sin(this.elapsed * 0.11) * 0.25, y: Math.sin(this.elapsed * 0.083) * 0.18 };
    view.x += ((isStill ? 0 : mouse.x + drift.x) - view.x) * share;
    view.y += ((isStill ? 0 : mouse.y + drift.y) - view.y) * share;
    const base = { x: SKY.x + SKY.drift * this.elapsed, y: SKY.y };
    this.sky.scroll.x = base.x + view.x * FOLLOWS.sky * 4;
    this.sky.scroll.y = base.y + view.y * FOLLOWS.sky * 4 - this.climb * 0.55;
    for (const { image, follows } of this.lands) {
      const { x, y } = this.shift(follows);
      image.setPosition(-SPARE + x, 560 + y);
    }
  }

  /** How far things of one layer have moved, because of the mouse and because the ship takes you up. */
  private shift(follows: number): Point {
    return { x: -this.view.x * follows, y: -this.view.y * follows * 0.45 + this.climb * (follows / FOLLOWS.hill) };
  }

  /** At the start of a journey, the whole land sinks below you. */
  private get climb(): number {
    const { launchedFor } = this;
    return launchedFor === undefined ? 0 : 300 * ramp(launchedFor, LAUNCH.burns, LAUNCH.all + 0.5) ** 1.5;
  }

  private addSunrise(): Phaser.GameObjects.Image {
    const size = 256;
    const glow = this.pictures.paint(size, size, (context) => {
      const light = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      light.addColorStop(0, css(rgb('#ff8a50'), 0.55));
      light.addColorStop(0.3, css(rgb('#d9543a'), 0.26));
      light.addColorStop(0.65, css(rgb('#8a2f4a'), 0.09));
      light.addColorStop(1, css(rgb('#8a2f4a'), 0));
      context.fillStyle = light;
      context.fillRect(0, 0, size, size);
    });
    return this.scene.add
      .image(STAR.x, STAR.y + 20, glow)
      .setDisplaySize(1500, 760)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTHS.star - 0.5);
  }

  private drawStar(): void {
    const { x, y } = this.shift(FOLLOWS.star);
    this.star.shape.setPosition(STAR.x + x, STAR.y + y);
    this.glow.setPosition(STAR.x + x, STAR.y + 20 + y);
    // A touch lets it flare up: quick at first, and then slowly fading, like the real ones.
    const t = this.flaredFor;
    const light = t < 0.14 ? t / 0.14 : Math.exp(-(t - 0.14) * 1.7);
    const size = STAR.radius * (4.6 + 3.4 * (1 - Math.exp(-t * 3)));
    this.flare.setPosition(STAR.x + x, STAR.y + y).setDisplaySize(size, size).setAlpha(t < 6 ? light * 0.62 : 0);
    this.glow.setAlpha(1 + (t < 6 ? light * 0.4 : 0));
  }

  private addLand(look: AgateLook, groundY: (x: number) => number, depth: number, follows: number): void {
    const area = { x: -SPARE, y: 560, width: VIEW.width + SPARE * 2, height: VIEW.height - 560 + SPARE };
    const outline: Outline = { groundY, cliffs: [] };
    const paint = new Agate(look).cut(fieldBelow(outline, area));
    const picture = this.pictures.paint(area.width, area.height, (context) => paint(context, area));
    this.lands.push({ image: this.scene.add.image(area.x, area.y, picture).setOrigin(0).setDepth(depth), follows });
  }

  private moveShip(): void {
    const { ship, launchedFor, puffedFor } = this;
    const { x, y } = this.shift(FOLLOWS.hill);
    // The hill is a little steep here, so the ship leans with it.
    const slope = Math.atan((hillY(SHIP.x + 30) - hillY(SHIP.x - 30)) / 60);
    const ground = hillY(SHIP.x) + 3 + y;
    if (launchedFor !== undefined) {
      const flying = Math.max(0, launchedFor - LAUNCH.burns);
      const height = (LAUNCH.pull / 2) * flying ** 2;
      ship
        .setPilot(launchedFor > LAUNCH.boards)
        .setFlame(launchedFor > LAUNCH.boards ? 1 : 0)
        .setLegs(RESTING_LEGS * Math.max(0, 1 - flying * 4))
        .setGround(height / SHIP.scale);
      ship.setPosition(SHIP.x + x + height * 0.36, ground - height).setRotation(slope * (1 - clamp01(flying * 3)) + 0.3 * clamp01(flying * 1.4));
      return;
    }
    // A touch lets it hop on its own flame.
    const hop = puffedFor < 0.7 ? Math.sin((puffedFor / 0.7) * Math.PI) ** 1.4 * 26 : 0;
    const landing = puffedFor > 0.7 && puffedFor < 1.4 ? Math.exp(-(puffedFor - 0.7) * 7) * Math.cos((puffedFor - 0.7) * 26) : 0;
    ship
      .setFlame(puffedFor < 0.34 ? 0.85 : 0)
      .setLegs(clamp01(RESTING_LEGS * (hop > 4 ? 0.2 : 1) + landing * 0.6))
      .setGround(hop / SHIP.scale)
      .setPosition(SHIP.x + x, ground - hop)
      .setRotation(slope);
  }

  private inviteFriends(seconds: number): void {
    this.untilFriend -= seconds;
    if (this.untilFriend > 0 || this.launchedFor !== undefined) return;
    const next = this.invited.shift();
    if (!next) return;
    this.untilFriend = FRIEND_EVERY;
    const { role, layer } = next;
    const ground = layer === 'ridge' ? ridgeY : hillY;
    this.friends.push({ layer, actor: new Actor(this.scene, this.pictures, ground, this.isStill, role) });
  }

  private moveFriends(seconds: number): void {
    const moment: Moment = {
      seconds,
      time: this.elapsed,
      scrollX: 0,
      scrollY: 0,
      back: 0,
      along: 0,
      dusk: 0,
      gust: 0.3,
      explorer: { x: -9999, y: 0, stepped: false },
    };
    const layers = { sky: this.shift(FOLLOWS.sky), ridge: this.shift(FOLLOWS.ridge), hill: this.shift(FOLLOWS.hill) };
    for (const { actor, layer } of this.friends) {
      Object.assign(actor.offset, layers[layer]);
      if (actor.role.who === 'ray') this.flyRay(actor);
      actor.update(moment);
    }
  }

  /** Once across the sky, up and down like a leaf on slow water. */
  private flyRay(actor: Actor): void {
    const t = ((this.elapsed + RAY.seconds * 0.24) % RAY.seconds) / RAY.seconds;
    actor.offset.x += RAY.from + (RAY.to - RAY.from) * t;
    actor.offset.y += Math.sin(this.elapsed * 0.35) * 26;
  }

  /** She has all the time in the world, and a cup of tea. */
  private drawLima(seconds: number): void {
    const { lima, launchedFor, elapsed: time, cheeredFor } = this;
    if (!lima) return;
    const { x, y } = this.shift(FOLLOWS.hill);
    const cheer = clamp01(Math.min((cheeredFor - 0.12) / 0.14, (CHEER_SECONDS - cheeredFor) / 0.3));
    // At the start of a journey, she waves.
    const waves = launchedFor === undefined ? cheer : clamp01(launchedFor * 4);
    const pose: Pose = {
      step: 0, pace: 0, air: 0, fall: 0, squash: 0, weight: 0.1, scan: 0, rest: 1, swim: 0, tilt: 0, wings: 0,
      cheer: waves,
      cup: waves > 0.05 ? 0 : 1,
      time: time + 1.7,
      scarf: scarfInWind(time + 1.7, 1, 1),
    };
    paintFigure(lima.figure, pose, lima.suit);
    lima.image.setPosition(LIMA.x + x, hillY(LIMA.x) + 1 + y).setScale(LIMA.size / FIGURE.scale);
    lima.image.setAlpha(Math.min(1, lima.image.alpha + seconds));
  }

  private drawExplorer(seconds: number, isStill: boolean): void {
    const { scale } = FIGURE;
    const { launchedFor, cheeredFor, elapsed: time } = this;
    const { x, y } = this.shift(FOLLOWS.hill);
    const boarding = launchedFor === undefined ? 0 : clamp01(launchedFor / LAUNCH.boards);
    const at = EXPLORER.x + (SHIP.x + 22 - EXPLORER.x) * boarding;
    const wantsToSit = this.sinceTouch > SITS_AFTER && cheeredFor > 3 && launchedFor === undefined ? 1 : 0;
    this.rest += (wantsToSit - this.rest) * (1 - Math.exp(-(wantsToSit ? 2.2 : 7) * seconds));
    const cheer = clamp01(Math.min(cheeredFor / 0.14, (CHEER_SECONDS - cheeredFor) / 0.3));
    const hopping = (cheeredFor - 0.08) / 0.46;
    const hop = hopping > 0 && hopping < 1 && !isStill ? HOP * 4 * hopping * (1 - hopping) : 0;
    const facing = boarding > 0 ? -1 : this.facing;
    const pose: Pose = {
      step: boarding > 0 ? (boarding * 1.6) % 1 : 0,
      pace: boarding > 0 && boarding < 1 ? 1 : 0,
      air: hop > 3 ? 1 : 0,
      fall: hopping > 0.5 ? 0.5 : -0.5,
      squash: hopping > 1 && hopping < 1.6 ? (1.6 - hopping) * 0.9 : 0,
      weight: 0.1,
      scan: 0,
      rest: this.rest,
      swim: 0,
      tilt: 0,
      wings: 0,
      cheer,
      // With a friend next to you, there is tea, too.
      cup: this.lima && this.rest > 0.9 ? 1 : 0,
      time,
      scarf: scarfInWind(time, facing, this.rest),
    };
    paintFigure(this.figure, pose, this.suit());
    this.figureImage
      .setVisible(boarding < 1)
      .setPosition(at + x, hillY(at) + 1 + y - hop)
      .setScale((facing * EXPLORER.size) / scale, EXPLORER.size / scale);
  }
}

function paintFigure(figure: Phaser.Textures.CanvasTexture, pose: Pose, suit: AstronautColors): void {
  const { scale, feetX, feetY } = FIGURE;
  const { context } = figure;
  figure.clear();
  context.save();
  context.scale(scale, scale);
  context.translate(feetX, feetY);
  drawAstronaut(context, pose, suit);
  context.restore();
  figure.refresh();
}
