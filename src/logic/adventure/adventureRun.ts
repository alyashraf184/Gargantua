import {
  BODY, ENERGY, ERUPTION, EXPOSURE, FLARE, GLASS, GUARDIAN, HEARTS, JET, PULSE, SHARDS, SKYFALL,
} from '../../config/adventureTuning';
import { COMFORT, SCAN, STONES, TEA } from '../../config/tuning';
import type { Adventure, CreaturePlace, FlarePlan, PhantomWall, Spot } from '../../data/adventure';
import type { Layout, Stretch } from '../../data/types';
import { placeAt, type Place } from '../comfort';
import { LightRides } from '../lightRides';
import { StoneTouch } from '../stones';
import { Terrain, type Wall } from '../terrain';
import { throwUp, type Walker, type WalkerBody, type WalkerEvents, type WalkerInput } from '../walker';
import { Brittle } from './brittle';
import { Chase } from './chase';
import { Cover } from './cover';
import { isHunting, type Creature } from './creature';
import { Eel } from './eel';
import type { AdventureEvent, Harm, Part } from './events';
import { FIRST_GEAR, type Gear } from './gear';
import { Floes, ledgesOf } from './floes';
import { Geysers } from './geysers';
import { GlassStorm, type Hail } from './glassStorm';
import { Guardian } from './guardian';
import { Lantern } from './lantern';
import { Lava } from './lava';
import { Leaper } from './leaper';
import { heightOf, MissionRun, type MissionNews } from './missionRun';
import { Meteors } from './meteors';
import { Moth } from './moth';
import { Parasol } from './parasol';
import { Rhythm, type Stage } from './rhythm';
import { Sail } from './sail';
import { isInside, isUnderRoof, Shadows, wayInto } from './shadows';
import { Skater } from './skater';
import { Skyfall, type Shower } from './skyfall';
import { Toys } from './toys';
import { Tumbler } from './tumbler';
import { Vitals } from './vitals';
import { Wishling } from './wishling';
import { Winds } from './winds';

/** So far below somebody, a dream stone is right there. */
const DREAM_BELOW = 40;
/** How finely we look for a comfortable place, in pixels. */
const LOOK_STEP = 24;

export interface AdventureInput extends WalkerInput {
  /** True while Reality View is on. */
  isHonest: boolean;
  /** True only on the tick when the pulse key was pressed. */
  pulse: boolean;
}

export interface AdventureOptions {
  /** Numbers of the shards that were found on earlier visits. */
  taken?: Iterable<number>;
  /** Numbers of the stones that already sing. */
  awake?: Iterable<number>;
  /** How many steps of the mission are already done. */
  stepsDone?: number;
  /** Numbers of the things that were already picked up for the next step. */
  items?: Iterable<number>;
  /** What was built in the workshop. */
  gear?: Gear;
  /** The middle of Lima's camp, if there is one. Nobody hunts there. */
  campX?: number;
  random?: () => number;
}

/** Builds the land of a planet, with or without the imagined parts of an adventure. */
export function buildTerrain(layout: Layout, adventure?: Adventure): Terrain {
  if (!adventure) return new Terrain(layout);
  const plain = new Terrain(layout);
  const wallOf = ({ x, width, height, foot }: PhantomWall): Wall => {
    const bottom = foot ?? Math.max(plain.groundY(x), plain.groundY(x + width));
    return { x, width, top: bottom - height, bottom };
  };
  const walls = adventure.phantomWalls.map(wallOf);
  const { phantoms, brittle = [], floes = [] } = adventure;
  const terrain = new Terrain(layout, { ledges: [...phantoms, ...brittle, ...floes.flatMap(ledgesOf)], walls });
  layout.ledges.forEach(({ floe }, index) => void (floe === 'calm' && terrain.goneLedges.add(index)));
  return terrain;
}

function createCreature(place: CreaturePlace, { pools, sea }: Layout, winds: Winds, flares?: FlarePlan): Creature {
  switch (place.kind) {
    case 'wishling':
      return new Wishling(place.roams, place.sleeps);
    case 'moth':
      return new Moth(place);
    case 'skater':
      return new Skater(place.roams);
    case 'tumbler':
      return new Tumbler(place.roams, winds);
    case 'lantern':
      return new Lantern(place);
    case 'eel':
      return new Eel(place);
    case 'parasol': {
      const lean = flares ? 1 / flares.slope : 0;
      return new Parasol(place.roams, flares?.from === 'right' ? -lean : lean);
    }
    case 'leaper': {
      if ('x' in place) return new Leaper({ from: place.x, to: place.x, y: sea?.y ?? 0 });
      const pool = pools[place.pool];
      if (!pool) throw new Error(`There is no pool number ${place.pool}.`);
      return new Leaper(pool);
    }
  }
}

/**
 * Everything dangerous on one planet, moved forward in small ticks together with
 * the explorer. It draws nothing and makes no sound. It only collects events, so
 * a test can play through a whole mission in a second.
 */
export class AdventureRun {
  readonly vitals: Vitals;
  readonly gear: Gear;
  readonly creatures: readonly Creature[];
  readonly mission: MissionRun;
  readonly skyfall: Skyfall;
  readonly winds: Winds;
  readonly shadows: Shadows | undefined;
  readonly flares: Rhythm | undefined;
  readonly volcano: Rhythm | undefined;
  readonly glass: GlassStorm | undefined;
  /** Where nothing from the sky can hit you. */
  readonly cover: Cover;
  readonly brittle: Brittle;
  readonly geysers: Geysers;
  readonly floes: Floes;
  readonly lava: Lava;
  readonly chase: Chase;
  readonly sail: Sail;
  readonly guardian: Guardian | undefined;
  /** Shards that fall while it rains stars. */
  readonly meteors: Meteors;
  /** The golden paths of Reality View. */
  readonly rides: LightRides;
  /** True during a big moment of the sky. */
  isSkyBusy = false;
  /** True while a mission is celebrated, and while Lima talks about it. */
  isLimaTalking = false;
  /** Everything that can carry you after a pulse. */
  readonly toys: Toys;
  /**
   * True while your hands are busy: you read something, or you repair something. Time stands still
   * then, and nothing can hurt you.
   */
  isTimeStill = false;
  /** True while there is something to read on the screen. Nobody begins to hunt you then. */
  isReading = false;
  /** Numbers of the shards that are gone. */
  readonly taken: Set<number>;
  /** The stone that was touched last on this visit. */
  checkpoint: number | undefined;
  /** Seconds left in which the keys do nothing, right after a hit. */
  dazedFor = 0;
  /** Seconds since the last pulse. */
  sincePulse = Infinity;
  /** True while the jetpack burns. */
  isJetting = false;
  /** Seconds left in which nobody hunts somebody who has just woken up and has not moved yet. */
  private wakesFor = 0;
  /** How warm or cold the suit is, from 1 (cozy) to 0. It lives in the scene. */
  comfort = 1;
  /** Everything that only needs to be moved along. */
  private readonly parts: readonly Part[];
  private readonly events: AdventureEvent[] = [];
  private readonly awake: Set<number>;
  private readonly touch: StoneTouch;
  private readonly roofs: readonly Stretch[];
  private exposedFor = 0;
  private hasPhantoms = true;
  private readonly campX: number;

  constructor(
    readonly adventure: Adventure,
    private readonly layout: Layout,
    private readonly terrain: Terrain,
    options: AdventureOptions = {},
  ) {
    const { taken = [], awake = [], stepsDone = 0, items = [], gear = FIRST_GEAR, campX = Infinity, random = Math.random } = options;
    this.gear = gear;
    this.campX = campX;
    this.vitals = new Vitals(gear.hearts, gear.energy);
    const roofs = [...layout.shelters, ...adventure.roofs];
    this.roofs = roofs;
    this.winds = new Winds(adventure, terrain, roofs);
    this.creatures = adventure.creatures.map((place) => createCreature(place, layout, this.winds, adventure.flares));
    this.toys = new Toys(this.creatures, terrain, (event) => this.tell(event), adventure.hasStrongMoths === true);
    this.taken = new Set(taken);
    this.awake = new Set(awake);
    this.touch = new StoneTouch(layout.stones, terrain);
    this.mission = new MissionRun(adventure.mission, terrain, stepsDone, items);
    this.skyfall = new Skyfall(terrain, roofs, random);
    this.cover = new Cover(terrain, layout, roofs, adventure.updrafts ?? []);
    this.volcano = adventure.volcano && new Rhythm(adventure.volcano, ERUPTION);
    this.glass = adventure.glass && new GlassStorm(adventure.glass, terrain, random);
    if (adventure.flares) {
      this.shadows = new Shadows(terrain, layout, adventure.flares, roofs);
      this.flares = new Rhythm(adventure.flares, FLARE);
    }
    const { brittle = [], geysers = [], floes = [], guardian, phantoms } = adventure;
    const firstThin = layout.ledges.length + phantoms.length;
    this.brittle = new Brittle(brittle, terrain, firstThin);
    this.floes = new Floes(floes, terrain, firstThin + brittle.length);
    this.geysers = new Geysers(geysers);
    this.lava = new Lava(layout.pools, this.mission);
    this.chase = new Chase(this.mission);
    this.sail = new Sail(this.mission);
    this.guardian = guardian && new Guardian(guardian, this.mission, terrain);
    this.meteors = new Meteors(layout, random);
    this.rides = new LightRides(layout.lightPaths ?? []);
    const { lava, chase, sail, meteors } = this;
    this.parts = [this.brittle, this.geysers, this.floes, lava, chase, sail, meteors, ...(this.guardian ? [this.guardian] : [])];
  }

  /** Is the ledge with this number one that Reality View takes away? */
  isImagined(ledge: number): boolean {
    const first = this.layout.ledges.length;
    return ledge >= first && ledge < first + this.adventure.phantoms.length;
  }

  /** Would somebody at this spot land on a dream stone by leaving Reality View? */
  isAboveDream({ x, y }: Walker): boolean {
    return this.adventure.phantoms.some((it) => x > it.x && x < it.x + it.width && it.y >= y - 2 && it.y - y < DREAM_BELOW);
  }

  /** Everything that happened since the last call. */
  takeEvents(): AdventureEvent[] {
    return this.events.splice(0);
  }

  get isEscaping(): boolean {
    return this.mission.isEscaping;
  }

  /** True while somebody tells something. Nobody should have to choose between listening and staying alive. */
  get isListening(): boolean {
    return this.isLimaTalking || this.mission.isListening;
  }

  /** The sky shows something, there is something to read, or a golden path carries you. Then nobody hunts, and nothing dangerous begins. */
  get isPeaceful(): boolean {
    return this.isSkyBusy || this.isReading || this.isListening || this.rides.isRiding;
  }

  /** Whoever is after you right now. There is never more than one. */
  get hunter(): Creature | undefined {
    return this.creatures.find(hunts);
  }

  /** Something big fills the whole place, or waits for its turn. So the small ones stay at home. */
  private get isBigDanger(): boolean {
    const isNext = [this.flares, this.volcano, this.glass?.rhythm].some((it) => it?.isDue);
    return isNext || this.isFlaring || this.isErupting || this.isHailing || this.guardian?.isAwake === true;
  }

  /** Is there enough energy to switch to Reality View? */
  get canLook(): boolean {
    return this.adventure.isLookFree === true || this.vitals.energy >= ENERGY.realityStart;
  }

  /**
   * True while a flare is coming, or already here. Somebody who has to run must not
   * have to hide, too. So the star waits, if it is not the reason for running.
   */
  get isFlaring(): boolean {
    const { flares, mission } = this;
    return flares !== undefined && flares.stage !== 'quiet' && (!mission.isEscaping || mission.sail !== undefined);
  }

  /** True while the volcano rumbles or erupts. In an escape it always does, and nobody has time to hide. */
  get isErupting(): boolean {
    return this.volcano !== undefined && this.volcano.stage !== 'quiet' && !this.isEscaping;
  }

  /** The same for a storm of glass. */
  get isHailing(): boolean {
    return this.glass !== undefined && this.glass.rhythm.stage !== 'quiet' && !this.isEscaping;
  }

  /** Can no lava bomb hit somebody with their feet at this spot? */
  isBelowSomething(x: number, y: number): boolean {
    return this.cover.covers(x, y, this.winds.isHot && !this.isHonest);
  }

  /** The way to the closest place where no bomb falls. Below zero is to the left. */
  wayToCover(x: number): number {
    return this.cover.wayFrom(x, this.winds.isHot && !this.isHonest);
  }

  /** What the suit feels at this spot. Shade that moves is as good as a roof of stone. */
  placeAt(x: number, y: number): Place {
    const place = placeAt(this.layout, x, y, this.isHonest);
    return place === 'harsh' && this.isInMovingShade(x, y) ? 'safe' : place;
  }

  /** Is somebody with their feet at this spot safe from the light of a flare? */
  isCovered(x: number, y: number): boolean {
    return (this.shadows?.covers(x, y) ?? true) || this.isInMovingShade(x, y);
  }

  /**
   * The shade below hats and behind the sail, at this height. All of it is
   * imagined, so it helps nobody who looks closely.
   */
  movingShades(y: number): Stretch[] {
    if (this.isHonest) return [];
    const hats = this.creatures.map((it) => (it instanceof Parasol ? it.shadeAt(y) : undefined));
    return [...hats, this.sail.shade].filter((it) => it !== undefined);
  }

  /** The way to the closest shade. Below zero is to the left, 0 means: right here. */
  wayToShade(x: number): number {
    const ground = this.terrain.groundY(x);
    return wayInto([...(this.shadows?.places ?? []), ...this.movingShades(ground)], x);
  }

  /** Where the mission goes on, seen from here. */
  goalFrom(x: number, y?: number): { x: number; y: number } | undefined {
    if (this.mission.step?.do !== 'calm') return this.mission.goalSpotFrom(x, y);
    return this.guardian && { x: this.guardian.x, y: this.guardian.y };
  }

  /**
   * The way to the closest place where the suit can recover. Below zero is to the
   * left, 0 means that there is none, or that you are there.
   */
  wayToComfort(x: number): number {
    const isGood = (at: number): boolean =>
      at > 0 && at < this.layout.width && this.placeAt(at, this.terrain.groundY(at)) === 'safe';
    for (let away = 0; away < this.layout.width; away += LOOK_STEP) {
      if (isGood(x + away)) return away;
      if (isGood(x - away)) return -away;
    }
    return 0;
  }

  /** Next to the ship and the singing stones, hearts and energy come back quickly. */
  isAtRest(x: number): boolean {
    if (Math.abs(x - this.layout.shipX) <= COMFORT.shipSafeRadius) return true;
    return this.layout.stones.some(
      (stone, index) =>
        this.awake.has(index) && Math.abs(stone.x - x) <= stone.width / 2 + STONES.reach * 3,
    );
  }

  /** Where the explorer wakes up after losing all hearts. */
  get restartX(): number {
    // Waking up at the finish line of an escape would be too easy.
    const { escapeStart } = this.mission;
    if (escapeStart !== undefined) return escapeStart;
    const stone = this.checkpoint === undefined ? undefined : this.layout.stones[this.checkpoint];
    return stone?.x ?? this.layout.shipX;
  }

  /** A window was open, and now the world goes on. Nobody should be hit before they know where they are. */
  resume(): void {
    this.vitals.protect(HEARTS.resumeSeconds);
  }

  /** Moves the explorer and then everything around them by one small tick. */
  tick(walker: Walker, input: AdventureInput, body: WalkerBody, seconds: number): WalkerEvents {
    this.showPhantoms(!input.isHonest);
    if (this.isTimeStill && !this.isEscaping) return this.holdStill(walker, input, body, seconds);
    const isDazed = this.dazedFor > 0;
    const direction = isDazed ? 0 : input.direction;
    this.isJetting = !isDazed && this.jets(walker, input, seconds);
    const wish = {
      direction,
      jump: input.jump && !isDazed,
      holdsJump: input.holdsJump,
      dives: input.dives,
      push: this.winds.pushOn(walker, direction) + (this.glass?.pushAt(walker.x, walker.y) ?? 0),
      // The rising air is imagined. Whoever looks closely falls down.
      lift: input.isHonest ? 0 : this.winds.liftAt(walker.x, walker.y),
      isJetting: this.isJetting,
    };
    this.toys.float(walker, wish, body, seconds);
    const events = this.toys.isRiding
      ? this.toys.carry(walker, wish, seconds)
      : this.rides.step(walker, wish, body, this.terrain, seconds, input.isHonest);
    if (!this.vitals.isDown) {
      this.toys.step(walker, input.jump, input.isHonest);
      this.step(walker, input, body, seconds);
    }
    return events;
  }

  /** Time stands still. Only you can move, and only what you do yourself goes on. */
  private holdStill(walker: Walker, input: AdventureInput, body: WalkerBody, seconds: number): WalkerEvents {
    const wish = { direction: input.direction, jump: input.jump, holdsJump: input.holdsJump, dives: input.dives };
    const events = this.rides.step(walker, wish, body, this.terrain, seconds, input.isHonest);
    this.isJetting = false;
    this.vitals.step(seconds, this.isAtRest(walker.x));
    return events;
  }

  /**
   * The jetpack lights up when jump is pressed again in the air. It burns until
   * the key is let go, the boots touch the ground, or the energy is used up.
   */
  private jets(walker: Walker, input: AdventureInput, seconds: number): boolean {
    const { gear, vitals } = this;
    const { standingOn, coyote, y } = walker;
    if (this.toys.isRiding || this.toys.isFloating || this.toys.hasSeedAt(walker) || !gear.hasJetpack || !input.holdsJump || standingOn !== null || this.terrain.carries(walker)) return false;
    const wantsStart = input.jump && coyote === 0;
    const canStart = wantsStart && vitals.energy >= JET.start;
    if (wantsStart && !canStart && !this.isJetting) this.events.push({ kind: 'too-tired' });
    if (!this.isJetting && !canStart) return false;
    // Up here the air gets too thin. The flame goes on, but it only holds you.
    return vitals.drain(JET.energyPerSecond, seconds) && y > JET.ceiling;
  }

  private step(walker: Walker, input: AdventureInput, body: WalkerBody, seconds: number): void {
    const { isHonest } = input;
    const isAtRest = this.isAtRest(walker.x);
    this.sincePulse += seconds;
    this.dazedFor = Math.max(0, this.dazedFor - seconds);
    this.wakesFor = input.direction !== 0 || input.jump ? 0 : Math.max(0, this.wakesFor - seconds);

    this.useEnergy(walker, input, isAtRest, seconds);
    this.blow(seconds);
    this.erupt(seconds);
    this.blowGlass(walker, isHonest, seconds);
    this.moveCreatures(walker, isHonest, seconds);
    for (const part of this.parts) {
      part.step({
        seconds,
        walker,
        body,
        terrain: this.terrain,
        isHonest,
        tell: (event) => this.tell(event),
        hurt: (by, fromX) => this.hurt(walker, by, fromX),
      });
    }
    this.dropRocks(walker, isHonest, seconds);
    this.shine(walker, seconds);
    this.weather(walker, seconds);
    this.collect(walker);
    this.touchStones(walker);
    this.workOnMission(walker, seconds);
  }

  private tell(event: AdventureEvent): void {
    this.events.push(event);
    if (event.kind === 'guardian' && event.what === 'calm') this.goOn(this.mission.calm());
  }

  /** True while Reality View is on. */
  private get isHonest(): boolean {
    return !this.hasPhantoms;
  }

  /** The same, for everybody who only wants to know. */
  get isLooking(): boolean {
    return this.isHonest;
  }

  private isInMovingShade(x: number, y: number): boolean {
    return isInside(this.movingShades(y), x);
  }

  /** Imagined platforms and walls are only there while Reality View is off. */
  private showPhantoms(isShown: boolean): void {
    if (isShown === this.hasPhantoms) return;
    this.hasPhantoms = isShown;
    const { goneLedges, goneWalls } = this.terrain;
    const change = (gone: Set<number>, index: number): void => void (isShown ? gone.delete(index) : gone.add(index));
    const first = this.layout.ledges.length;
    this.adventure.phantoms.forEach((_, index) => change(goneLedges, first + index));
    this.adventure.phantomWalls.forEach((_, index) => change(goneWalls, index));
  }

  private touchStones({ x, y }: Walker): void {
    const stone = this.touch.update(x, y);
    if (stone === undefined) return;
    this.awake.add(stone);
    if (this.checkpoint === stone) return;
    this.checkpoint = stone;
    this.events.push({ kind: 'checkpoint', stone });
  }

  /** The machine of the mission has been used long enough. @param item the number of a thing that was turned */
  useMachine(item?: number): void {
    this.goOn(this.mission.use(item));
    if (this.isEscaping) this.quietDown();
  }

  private goOn(news: MissionNews | undefined): void {
    if (news) this.events.push({ kind: 'mission', news });
  }

  /** Reality View goes off. For a moment nothing can hurt, wherever you stand. */
  leaveReality(): void {
    this.vitals.protect(HEARTS.graceSeconds);
  }

  /** Awake again at a checkpoint. Everything that was found stays found. */
  restart(): void {
    this.vitals.refill();
    this.vitals.protect(HEARTS.restartSeconds);
    this.wakesFor = HEARTS.wakingSeconds;
    this.dazedFor = 0;
    this.exposedFor = 0;
    this.comfort = 1;
    for (const creature of this.creatures) creature.reset();
    for (const part of this.parts) part.reset();
    this.toys.reset();
    this.rides.letGo();
    this.skyfall.clear();
    this.glass?.clear();
    this.quietDown();
    this.mission.restart();
  }

  /** Everything that comes again and again takes a longer break. */
  private quietDown(): void {
    this.flares?.calmDown();
    this.volcano?.calmDown();
    this.glass?.rhythm.calmDown();
    this.winds.storm?.calmDown();
  }

  private useEnergy(
    walker: Walker,
    { isHonest, pulse }: AdventureInput,
    isAtRest: boolean,
    seconds: number,
  ): void {
    const { vitals } = this;
    vitals.step(seconds, isAtRest);
    if (isHonest) {
      if (!isAtRest && !this.adventure.isLookFree && !vitals.drain(ENERGY.realityPerSecond, seconds)) {
        this.events.push({ kind: 'energy-empty' });
      }
      // The pulse belongs to the imagined world, just like the creatures.
      return;
    }
    if (!pulse || this.sincePulse < PULSE.pauseSeconds) return;
    if (!vitals.pay(ENERGY.pulse)) {
      this.events.push({ kind: 'too-tired' });
      return;
    }
    this.sincePulse = 0;
    this.goOn(this.mission.feelPulse(walker.x, walker.y, this.gear.pulse.reach));
    const y = walker.y - BODY.height / 2;
    const inReach = this.creatures.filter(
      (it) => Math.hypot(it.x - walker.x, it.y - y) - it.size <= this.gear.pulse.reach,
    );
    const { stunSeconds } = this.gear.pulse;
    const stunned = inReach.filter((it) => it.stun(this.terrain, stunSeconds)).length;
    const hasCalmed = this.guardian?.feelPulse(walker, this.gear.pulse.reach) ?? false;
    this.events.push({ kind: 'pulse', stunned: stunned + Number(hasCalmed) });
  }

  private blow(seconds: number): void {
    const { winds } = this;
    winds.gale = this.mission.gale;
    const stage = winds.step(seconds);
    if (stage) this.events.push({ kind: 'storm', stage });
  }

  private erupt(seconds: number): void {
    const { volcano } = this;
    if (!volcano) return;
    const stage = this.moveOn(volcano, seconds);
    if (stage) this.events.push({ kind: 'eruption', stage });
    this.winds.isHot = volcano.stage !== 'quiet';
  }

  /**
   * Something big comes again and again. It does not get in the way of a guardian,
   * and it is the reason for running in an escape.
   *
   * @returns the new stage, at the moment when it changes
   */
  private moveOn(rhythm: Rhythm, seconds: number): Stage | undefined {
    if (this.isEscaping) {
      const isNew = rhythm.stage !== 'here';
      rhythm.stay();
      return isNew ? 'here' : undefined;
    }
    if (rhythm.left === Infinity) {
      rhythm.calmDown();
      return 'quiet';
    }
    const hasToWait = this.guardian?.isAwake || this.isPeaceful;
    return rhythm.stage !== 'quiet' || !hasToWait ? rhythm.step(seconds, this.hunter === undefined) : undefined;
  }

  /** The wind and its glass could be real. Only the glass of a guardian is imagined. */
  private blowGlass(walker: Walker, isHonest: boolean, seconds: number): void {
    const { glass } = this;
    if (!glass) return;
    const stage = this.moveOn(glass.rhythm, seconds);
    if (stage) this.events.push({ kind: 'glass', stage });
    const { flies, hit } = glass.step(seconds, this.hail, walker);
    if (flies) this.events.push({ kind: 'glass-flies' });
    if (hit && (hit.isReal || !isHonest)) this.hurt(walker, 'glass', walker.x - 1);
  }

  private get hail(): Hail | undefined {
    if (this.guardian?.isRaining) return { pace: GLASS.guardianPace, isReal: false };
    if (this.glass?.rhythm.stage !== 'here') return undefined;
    return { pace: this.isEscaping ? GLASS.chasePace : 1, isReal: true };
  }

  private moveCreatures(walker: Walker, isHonest: boolean, seconds: number): void {
    const { x, y, standingOn } = walker;
    const isAtShip = Math.abs(x - this.layout.shipX) <= COMFORT.shipSafeRadius;
    const isAtCamp = Math.abs(x - this.campX) <= TEA.peace && isOnFloor(this.terrain, x, y);
    const isFair = !isHonest && !isAtShip && !isAtCamp && !this.isPeaceful && this.wakesFor === 0;
    const isHidden = isUnderRoof(this.roofs, this.terrain, x, y);
    const prey = { x, y, isOnGround: standingOn !== null };
    const isBusyEnough = this.isBigDanger;
    for (const creature of this.creatures) {
      // One after the other, please. Whoever comes second has to wait for its turn.
      const { hunter } = this;
      const isItsTurn = !isBusyEnough && (hunter === undefined || hunter === creature);
      // A moth comes from above, and there is no way through a roof.
      const canFind = isFair && isItsTurn && !(isHidden && creature.kind === 'moth');
      const what = creature.step(seconds, { ...prey, isFair: canFind }, this.terrain);
      if (what) this.events.push({ kind: 'creature', what, creature });
      if (isHonest || !creature.isDangerous || !touches(creature, walker)) continue;
      this.hurt(walker, creature.kind, creature.x);
    }
  }

  private dropRocks(walker: Walker, isHonest: boolean, seconds: number): void {
    for (const rock of this.skyfall.step(seconds, this.shower, walker)) {
      this.events.push({ kind: 'impact', x: rock.x, y: rock.y });
      if ((isHonest && !rock.isReal) || !this.skyfall.hits(rock, walker.x, walker.y)) continue;
      this.hurt(walker, rock.isReal ? 'bomb' : 'rock', rock.x);
    }
  }

  private get shower(): Shower {
    const { guardian, volcano, adventure } = this;
    const { step } = this.mission;
    // A guardian that makes rocks fall is only imagined. But there could really be volcanoes.
    const isReal = volcano !== undefined;
    // In a storm of glass, no rocks fall.
    if (this.glass) return { where: undefined };
    if (guardian?.isRaining) return { where: [guardian.plan.arena], pace: GUARDIAN.rainPace };
    if (step?.do === 'reach' && step.skyfall) return { where: step.skyfall, isReal };
    if (volcano?.stage === 'here' && !this.isEscaping) return { where: this.cover.openSky, pace: ERUPTION.pace, isReal };
    return { where: adventure.drizzle, pace: SKYFALL.drizzle };
  }

  /** The light of a flare is real, so Reality View does not help against it. */
  private shine(walker: Walker, seconds: number): void {
    const { flares, mission } = this;
    if (!flares || (this.isEscaping && !mission.sail)) return;
    if (mission.sail) {
      if (flares.stage !== 'here') this.events.push({ kind: 'flare', stage: 'here' });
      flares.stay();
    } else if ((mission.isDone || this.isPeaceful) && flares.stage === 'quiet') {
      // The work is done, and from now on nobody has to wait in the shade. Or the sky has something better to show.
      return;
    } else {
      // The giant flare is over as soon as somebody has reached the goal.
      if (flares.left === Infinity) flares.calmDown();
      const stage = flares.step(seconds, this.hunter === undefined);
      if (stage) this.events.push({ kind: 'flare', stage });
    }
    if (flares.stage !== 'here' || this.isCovered(walker.x, walker.y)) return;
    this.hurt(walker, 'flare');
  }

  /** Too cold or too hot for too long. */
  private weather(walker: Walker, seconds: number): void {
    if (this.comfort > 0) {
      this.exposedFor = 0;
      return;
    }
    this.exposedFor += seconds;
    if (this.exposedFor < EXPOSURE.secondsPerHeart) return;
    this.exposedFor = 0;
    this.hurt(walker, 'weather');
  }

  private collect({ x, y }: Walker): void {
    this.adventure.shards.forEach((shard, index) => {
      if (this.taken.has(index) || !isInReach(shard, this.terrain, x, y)) return;
      this.taken.add(index);
      this.events.push({ kind: 'shard', index });
    });
  }

  private workOnMission(walker: Walker, seconds: number): void {
    const news = this.mission.update(seconds, walker.x, walker.y, walker.standingOn === null);
    this.goOn(news);
    if (news?.kind !== 'late' || this.vitals.isDown) return;
    this.vitals.loseAll();
    this.toys.letGo();
    this.events.push({ kind: 'down', by: 'time' });
  }

  /** @param fromX where it came from. The explorer flies to the other side. */
  private hurt(walker: Walker, by: Harm, fromX?: number): void {
    // What was already on its way may still arrive while Lima talks, and the cold is always there.
    if (this.isListening || !this.vitals.hurt()) return;
    // Nobody can hold on to a moth, or to a path of light, after a bump like that.
    this.toys.letGo();
    this.rides.letGo();
    this.events.push(this.vitals.isDown ? { kind: 'down', by } : { kind: 'hurt', by });
    if (fromX === undefined || this.vitals.isDown) return;
    this.dazedFor = HEARTS.dazedSeconds;
    walker.vx = (walker.x < fromX ? -1 : 1) * HEARTS.knockSpeed;
    throwUp(walker, HEARTS.knockUp);
  }
}

/** Can somebody whose boots are here take this shard? */
export function isInReach(shard: Spot, terrain: Terrain, x: number, y: number): boolean {
  const upAndDown = y - BODY.height / 2 - (heightOf(shard, terrain) - SHARDS.height);
  return Math.abs(shard.x - x) <= SHARDS.reach && Math.abs(upAndDown) <= SHARDS.reach;
}

/** Whoever waits for a storm, or only floats around, is not after anybody. */
const hunts = (creature: Creature): boolean =>
  creature.kind !== 'tumbler' && creature.kind !== 'lantern' && creature.kind !== 'parasol' && isHunting(creature);

/** High above a camp, or far below it, nobody thinks about tea. */
const isOnFloor = (terrain: Terrain, x: number, y: number): boolean => Math.abs(terrain.groundY(x) - y) < SCAN.reachUpAndDown;

/** A round creature against the upright body of the explorer. */
function touches({ x, y, size }: Creature, walker: Walker): boolean {
  const { halfWidth, height } = BODY;
  const nearX = Math.min(walker.x + halfWidth, Math.max(walker.x - halfWidth, x));
  const nearY = Math.min(walker.y, Math.max(walker.y - height, y));
  return Math.hypot(nearX - x, nearY - y) < size;
}
