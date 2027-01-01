import Phaser from 'phaser';
import { CRAWLER, TUMBLER } from '../config/adventureTuning';
import { planetById } from '../data/planets';
import type { Crawler } from '../logic/adventure/crawler';
import type { Guardian, GuardianMood } from '../logic/adventure/guardian';
import { Lantern } from '../logic/adventure/lantern';
import { Moth } from '../logic/adventure/moth';
import { Parasol } from '../logic/adventure/parasol';
import type { Tumbler } from '../logic/adventure/tumbler';
import type { Terrain } from '../logic/terrain';
import type { Rgb } from './color';
import type { Stage } from '../surface/stage';
import { CrawlerArt } from './adventure/crawlerArt';
import type { GuardianBody } from './adventure/guardianArt';
import { LanternArt } from './adventure/lanternArt';
import { CREATURE_LOOKS, type CreatureLook } from './adventure/looks';
import { MothArt } from './adventure/mothArt';
import { ParasolArt } from './adventure/parasolArt';
import { RamBody } from './adventure/ramArt';
import { RayBody } from './adventure/rayArt';
import { StormEelBody } from './adventure/stormEelArt';
import { TumblerArt } from './adventure/tumblerArt';
import { TurtleBody } from './adventure/turtleArt';
import { WormBody } from './adventure/wormArt';
import type { ArtKit, Moment } from './kit';
import type { Pictures } from './pictures';
import type { Puffs } from './puffs';

/**
 * Creatures that are only there to be looked at: on the hill of the title, or far away on
 * a horizon. They are drawn exactly like the ones in the adventures. This file gives them
 * an empty stage of their own, and then moves, shrinks and colors the whole creature.
 */

export type ActorName = 'crawler' | 'moth' | 'tumbler' | 'lantern' | 'parasol' | 'turtle' | 'worm' | 'ray' | 'ram' | 'eel';

/** Where they come from. They wear the colors of that planet. */
const HOMES: Readonly<Record<ActorName, string>> = {
  crawler: 'trappist-1e',
  moth: 'trappist-1e',
  turtle: 'trappist-1h',
  tumbler: 'trappist-1g',
  lantern: 'trappist-1f',
  parasol: 'trappist-1b',
  worm: '55-cancri-e',
  ray: 'lhs-1140-b',
  ram: 'lp-791-18-d',
  eel: 'hd-189733-b',
};

/**
 * - "leaps": a crawler breaches out of the ground in a long bow, like a whale
 * - "rolls": a tumbler rolls along with the wind, and comes back on the other side
 * - "dives": a worm comes up, looks around, and is gone for a while
 */
export type Habit = 'leaps' | 'rolls' | 'dives';

export interface Role {
  who: ActorName;
  /** Where its feet are. Whoever flies stays around this point. */
  x: number;
  y: number;
  /** 1 is as big as in an adventure. */
  size: number;
  depth: number;
  facing?: -1 | 1;
  /** How far it strolls or floats to both sides, or up and down. */
  range?: number;
  /** What it does if nobody disturbs it. Only for the big ones. */
  mood?: GuardianMood;
  /** Slower than 1 for a giant that walks calmly. */
  tempo?: number;
  /** What it is busy with, instead of only being there. */
  habit?: Habit;
  /** For a horizon: the color of the air in between, and how much of it there is, from 0 to 1. */
  haze?: { color: Rgb; share: number };
  /** For a horizon: how much it moves along when the view does. */
  scroll?: { x: number; y: number };
}

/** One leap of a giant: how far, how high, and how long the breaks are. In the numbers of a crawler. */
const LEAP = { across: 330, high: 235, seconds: 2.3, tail: 0.5, breaks: [9, 21], first: [2, 9] } as const;
/** Pixels per second, without wind and with a storm. */
const ROLL = { calm: 34, storm: 210 };
/** How long a worm stays in each part of its day. In seconds. */
const DIVE = { up: [6, 10], sinks: 1.1, down: [7, 15], bursts: 0.6 } as const;
/** How long somebody is surprised who was touched. In seconds. */
const STARTLED_SECONDS = 1.15;
const FADE_IN_SECONDS = 1.2;
const NOBODY = { x: -9999, y: 0, isFair: false, isOnGround: true };

type Part = Phaser.GameObjects.Image;
type Place = Pick<Part, 'x' | 'y' | 'scaleX' | 'scaleY' | 'alpha'>;

interface Performance {
  update(moment: Moment): void;
  startle(): void;
}

/** What a big creature needs to know about itself. */
type Body = Pick<Guardian, 'x' | 'y' | 'facing' | 'mood' | 'since'>;

export class Actor {
  private readonly parts: Part[] = [];
  /** Where the creature has put its parts, before all of it was moved and shrunk. */
  private readonly own: Place[] = [];
  private readonly play: Performance;
  private age = 0;
  /** Moves the whole creature, for example along the sky. */
  readonly offset = { x: 0, y: 0 };
  /** 1 is there, and 0 is invisible. */
  presence = 1;

  constructor(
    scene: Phaser.Scene,
    pictures: Pictures,
    /** The real ground below it, at every x. */
    private readonly groundY: (x: number) => number,
    private readonly isStill: () => boolean,
    readonly role: Role,
    /** On a planet, they belong to the painted world. Reality View does not show them. */
    private readonly host?: Stage,
  ) {
    const planet = planetById(HOMES[role.who]);
    const kit = {
      scene,
      pictures,
      planet,
      adventure: undefined,
      isStill: this.isStill,
      stage: this.makeStage(role),
      terrain: this.makeGround(),
    } as unknown as ArtKit;
    this.play = this.cast(kit, CREATURE_LOOKS[planet.terrain]);
  }

  /** Call every frame. */
  update(moment: Moment): void {
    const { parts, own, role, offset } = this;
    const { x, y, size, haze } = role;
    this.age += moment.seconds;
    parts.forEach((part, i) => Object.assign(part, own[i]));
    this.play.update(moment);
    const fade = Math.min(1, this.age / FADE_IN_SECONDS) * this.presence;
    parts.forEach((part, i) => {
      own[i] = { x: part.x, y: part.y, scaleX: part.scaleX, scaleY: part.scaleY, alpha: part.alpha };
      part.setPosition(x + (part.x - x) * size + offset.x, y + (part.y - y) * size + offset.y);
      part.setScale(part.scaleX * size, part.scaleY * size);
      if (haze) this.fog(part, haze, moment.dusk);
      if (fade < 1) part.setAlpha(part.alpha * fade);
    });
  }

  /** What is far away is only a little bit of itself. The rest is the color of the air. */
  private fog(part: Part, { color, share }: NonNullable<Role['haze']>, dusk: number): void {
    // Lights shine through the fog, but weaker.
    if (part.blendMode === Phaser.BlendModes.ADD || !('setTint' in part)) {
      part.setAlpha(part.alpha * (1 - share));
      return;
    }
    const own = Math.round(255 * (1 - share));
    const [r, g, b] = color.map((it) => Math.round(it * share * (1 - 0.85 * dusk)));
    part
      .setTint((own << 16) | (own << 8) | own)
      .setTint2((r << 16) | (g << 8) | b)
      .setTintMode(Phaser.TintModes.MULTIPLY_ADD);
  }

  /** Somebody has touched it. */
  startle(): void {
    this.play.startle();
  }

  /** How far this point is from the middle of the creature. */
  distanceTo(x: number, y: number): number {
    const seen = this.parts.filter(({ visible, alpha }) => visible && alpha > 0.3);
    if (seen.length === 0) return Infinity;
    return Math.min(...seen.map((it) => Math.hypot(it.x - x, it.y - y) - Math.min(60, it.displayWidth * 0.36)));
  }

  /** A stage without a second world. Whatever belongs to Reality View is made, but never shown. */
  private makeStage({ depth, scroll }: Role): Pick<Stage, 'addPainted' | 'addHonest' | 'addMeasured'> {
    const show = <T extends Phaser.GameObjects.GameObject>(object: T, own: number): T => {
      const part = object as unknown as Part;
      // All parts lie in one thin layer, and keep their order inside of it.
      if (this.host) this.host.addPainted(part, depth + own * 0.001);
      else {
        if (!part.displayList) part.addToDisplayList();
        part.setDepth(depth + own * 0.001);
      }
      if (scroll) part.setScrollFactor(scroll.x, scroll.y);
      this.parts.push(part);
      this.own.push({ x: part.x, y: part.y, scaleX: part.scaleX, scaleY: part.scaleY, alpha: part.alpha });
      return object;
    };
    const hide = <T extends Phaser.GameObjects.GameObject>(object: T): T => {
      object.removeFromDisplayList();
      return object;
    };
    return { addPainted: show, addMeasured: show, addHonest: hide } as unknown as Stage;
  }

  /** The creature thinks that it has its full size. So the ground has to look bigger to it, too. */
  private makeGround(): Terrain {
    const { x, y, size } = this.role;
    const groundY = (at: number): number => y + (this.groundY(x + (at - x) * size) - y) / size;
    return { groundY, floorY: groundY, sea: undefined, sky: undefined } as unknown as Terrain;
  }

  private cast(kit: ArtKit, look: CreatureLook): Performance {
    const { who, x, y, facing = 1, range = 0 } = this.role;
    const puffs = { burst: () => {} } as unknown as Puffs;
    switch (who) {
      case 'crawler': {
        const { size } = CRAWLER;
        const state = { x, y: kit.terrain.groundY(x) - size * 0.6, size, facing, mood: 'tired', since: 0, stunnedFor: 0, sinceBounce: 9, middle: x };
        const art = new CrawlerArt(kit, state as unknown as Crawler, look, puffs);
        if (this.role.habit === 'leaps') return leaping(kit, state, art, () => this.isStill());
        return {
          update: (moment) => {
            state.sinceBounce += moment.seconds;
            art.update(moment);
          },
          startle: () => void (state.sinceBounce = 0),
        };
      }
      case 'tumbler': {
        const { size } = TUMBLER;
        const state = { x, y: kit.terrain.groundY(x) - size, size, facing, mood: 'sitting', since: 0, stunnedFor: 0, rolled: 0 };
        const art = new TumblerArt(kit, state as unknown as Tumbler, look, puffs);
        if (this.role.habit === 'rolls') return rolling(kit, state, art, range, () => this.isStill());
        let surprised = 0;
        return {
          update: (moment) => {
            surprised -= moment.seconds;
            // It rolls itself up and spins on the spot for joy.
            const isRolling = surprised > 0;
            state.mood = isRolling ? 'rolling' : 'sitting';
            if (isRolling) state.rolled += moment.seconds * 14;
            state.y = kit.terrain.groundY(x) - size - (isRolling ? Math.abs(Math.sin(surprised * 5.4)) * 34 : 0);
            art.update(moment);
          },
          startle: () => void (surprised = STARTLED_SECONDS),
        };
      }
      case 'moth': {
        const moth = new Moth({ x, y });
        const art = new MothArt(kit, moth, look);
        let surprised = 0;
        return {
          update: (moment) => {
            moth.step(moment.seconds, NOBODY, kit.terrain);
            surprised -= moment.seconds;
            if (surprised > 0) moth.mood = 'aiming';
            else if (moth.mood === 'aiming') moth.mood = 'returning';
            art.update(moment);
          },
          startle: () => {
            surprised = STARTLED_SECONDS;
            moth.since = 0;
          },
        };
      }
      case 'lantern': {
        const lantern = new Lantern({ x, y, range: range || 40 });
        const art = new LanternArt(kit, lantern, look);
        return {
          update: (moment) => {
            lantern.step(moment.seconds, NOBODY, kit.terrain);
            art.update(moment);
          },
          startle: () => {
            lantern.mood = 'rising';
            lantern.since = 0;
          },
        };
      }
      case 'parasol': {
        const giant = new Parasol({ from: x - (range || 1), to: x + (range || 1) }, 0);
        const art = new ParasolArt(kit, giant, look, () => false);
        return {
          update: (moment) => {
            giant.step(moment.seconds, NOBODY, kit.terrain);
            art.update(moment);
          },
          startle: () => void giant.stun(kit.terrain, STARTLED_SECONDS * 1.6),
        };
      }
      default:
        return this.castGiant(kit, look, who);
    }
  }

  private castGiant(kit: ArtKit, look: CreatureLook, who: 'turtle' | 'worm' | 'ray' | 'ram' | 'eel'): Performance {
    const { x, y, facing = 1, range = 0, mood = 'calm', tempo = 1 } = this.role;
    const flies = who === 'ray' || who === 'eel';
    const state: Body & Record<string, unknown> = {
      x,
      y: flies ? y : kit.terrain.groundY(x),
      facing,
      mood,
      since: 0,
      isAwake: false,
      plan: { arena: { from: x - 500, to: x + 500 } },
    };
    const guardian = state as unknown as Guardian;
    const BODIES = { turtle: TurtleBody, worm: WormBody, ray: RayBody, ram: RamBody, eel: StormEelBody };
    const body: GuardianBody = new BODIES[who](kit, guardian, look);
    let surprised = 0;
    let time = 0;
    const day = this.role.habit === 'dives' ? new DayOfAWorm() : undefined;
    return {
      update: (moment) => {
        state.since += moment.seconds;
        surprised -= moment.seconds;
        time += moment.seconds * (surprised > 0 ? 1 : tempo);
        const usual = day && !this.isStill() ? day.step(moment.seconds) : mood;
        const now: GuardianMood = surprised > 0 && usual !== 'digging' ? 'startled' : usual;
        if (now !== state.mood) Object.assign(state, { mood: now, since: 0 });
        if (range > 0 && surprised <= 0) this.stroll(state, moment.seconds, range, tempo);
        if (!flies) state.y = kit.terrain.groundY(state.x);
        body.pose({ ...moment, time });
      },
      startle: () => void (surprised = STARTLED_SECONDS),
    };
  }

  /** Slowly to one side, and back again. */
  private stroll(state: Body, seconds: number, range: number, tempo: number): void {
    const { x } = this.role;
    state.x += state.facing * 58 * tempo * seconds;
    if (Math.abs(state.x - x) > range) {
      state.x = x + Math.sign(state.x - x) * range;
      state.facing = state.x > x ? -1 : 1;
    }
  }
}

const within = ([least, most]: readonly [number, number]): number => least + Math.random() * (most - least);

/** Now and then, a giant crawler breaches out of the ground, flies in a long bow, and is gone again. */
function leaping(
  kit: ArtKit,
  state: { x: number; y: number; facing: -1 | 1; mood: string; since: number },
  art: CrawlerArt,
  isStill: () => boolean,
): Performance {
  const home = state.x;
  let wait = within(LEAP.first);
  let share = 0;
  let start = home;
  return {
    update: (moment) => {
      state.since += moment.seconds;
      if (wait > 0) {
        if (!isStill()) wait -= moment.seconds;
        state.mood = 'hidden';
        state.y = kit.terrain.groundY(state.x) + 60;
        if (wait <= 0) {
          share = 0;
          state.facing = Math.random() < 0.5 ? -1 : 1;
          start = home + (Math.random() - 0.5) * 240 - (state.facing * LEAP.across) / 2;
        }
      } else {
        share += moment.seconds / LEAP.seconds;
        state.mood = 'leaping';
        state.x = start + state.facing * LEAP.across * share;
        const ground = kit.terrain.groundY(state.x);
        state.y = ground + 46 - 4 * share * (1 - share) * LEAP.high;
        // The head is back in the ground, but the tail still has to follow.
        if (share > 1 + LEAP.tail) wait = within(LEAP.breaks);
      }
      art.update(moment);
    },
    // It has heard you, and says hello.
    startle: () => void (wait = Math.min(wait, 0.25)),
  };
}

/** Over the hills with the wind, and in again on the other side. */
function rolling(
  kit: ArtKit,
  state: { x: number; y: number; size: number; mood: string; rolled: number },
  art: TumblerArt,
  range: number,
  isStill: () => boolean,
): Performance {
  const home = state.x;
  let hop = 0;
  return {
    update: (moment) => {
      const speed = isStill() ? 0 : ROLL.calm + (ROLL.storm - ROLL.calm) * moment.gust;
      hop = Math.max(0, hop - moment.seconds);
      state.mood = speed > 0 ? 'rolling' : 'sitting';
      state.x += speed * moment.seconds;
      if (state.x > home + range) state.x -= range * 2;
      state.rolled += (speed * moment.seconds) / state.size;
      state.y = kit.terrain.groundY(state.x) - state.size - Math.sin((hop / 0.7) * Math.PI) * 60;
      art.update(moment);
    },
    startle: () => void (hop = 0.7),
  };
}

/** Up, look around, down again, and after a while with a big jump up. */
class DayOfAWorm {
  private mood: GuardianMood = 'digging';
  private left = 3 + Math.random() * 5;

  step(seconds: number): GuardianMood {
    this.left -= seconds;
    if (this.left > 0) return this.mood;
    const [next, lasts] = (
      {
        digging: ['bursting', DIVE.bursts],
        bursting: ['waiting', within(DIVE.up)],
        waiting: ['sinking', DIVE.sinks],
      } as Record<string, [GuardianMood, number]>
    )[this.mood] ?? ['digging', within(DIVE.down)];
    this.mood = next;
    this.left = lasts;
    return next;
  }
}
