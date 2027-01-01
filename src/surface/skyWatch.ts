import { CrossingArt } from '../art/grandSky/crossingArt';
import { DeepSky } from '../art/grandSky/deepSky';
import { Nightfall } from '../art/grandSky/nightfall';
import { StarRain } from '../art/grandSky/starRain';
import type { ArtKit, Moment, WorldArt } from '../art/kit';
import { SKY_SHOW, WIDE_VIEW } from '../config/tuning';
import type { GrandSky } from '../data/types';
import type { AdventureRun } from '../logic/adventure/adventureRun';
import { isInside } from '../logic/adventure/shadows';
import { ramp } from '../logic/ease';
import { SkyShow, type ShowKind } from '../logic/skyShow';
import { stoneId } from '../logic/stones';
import type { Walker } from '../logic/walker';
import { WideView, type Wish } from '../logic/wideView';
import type { Services } from '../services';
import type { WorldLabel } from '../ui/worldLabels';
import type { CameraRig } from './cameraRig';

/** What the explorer thinks when it begins. It says where to look, so no box has to. */
const THOUGHTS: Readonly<Record<ShowKind, string>> = {
  crossing: 'Look up! Somebody is walking past the star.',
  shower: 'It is raining stars!',
};
const CATCH = 'It is raining stars! And some of them are shards.';
/** Lower than this on the screen, the hills hide a part of the star. */
const HIGH_ENOUGH = 345;
/** Even when no planet is there, a dimmed star shows a bit of its corona. */
const FAINT_CORONA = 0.35;
const NOTHING: Wish = { back: 0, up: 0 };

/** What the scene knows about this moment. */
export interface Below {
  walker: Walker;
  /** Nobody hunts, talks or explains anything, and the player has no window open. */
  isQuiet: boolean;
  /** Something is after the player. */
  isAlarmed: boolean;
  /** A golden path carries the player. */
  isGliding: boolean;
}

/**
 * The big moments of the sky on one planet, and the wide view that belongs to them.
 * The rules are in logic/skyShow.ts and logic/wideView.ts. Here they meet the
 * pictures, the music and the adventure.
 */
export class SkyWatch {
  private readonly show: SkyShow;
  private readonly wide = new WideView();
  private readonly night: Nightfall;
  private readonly deep: DeepSky;
  private readonly crossing: CrossingArt;
  private readonly rain: StarRain;
  /** How many of the stones have sung during this crossing. */
  private sung = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly plan: GrandSky,
    private readonly world: WorldArt,
    private readonly rig: CameraRig,
    private readonly app: Services,
    /** Undefined in calm mode. Then there is a lot to see, but nothing to catch. */
    private readonly run: AdventureRun | undefined,
    private readonly think: (text: string) => void,
    isArriving: boolean,
  ) {
    this.show = new SkyShow(plan);
    this.night = new Nightfall(kit.scene);
    this.deep = new DeepSky(kit);
    this.rain = new StarRain(kit);
    this.crossing = new CrossingArt(kit, () => world.star());
    if (isArriving && !kit.isStill()) this.wide.beginAt(WIDE_VIEW.arrival);
  }

  /** How dark the painted world is. Reality View shows the light as it really is. */
  get dusk(): number {
    return this.show.dusk * (1 - this.kit.stage.realityAmount);
  }

  /** True during a crossing or a shower. */
  get isOn(): boolean {
    return this.show.kind !== undefined;
  }

  /** True while the music should be careful, too. */
  get isHushed(): boolean {
    const { kind, age } = this.show;
    return kind === 'crossing' && age > SKY_SHOW.crossing.enters && age < SKY_SHOW.crossing.leaves - 2;
  }

  /** Call while the game goes on, after every step of the explorer. */
  update(seconds: number, { isQuiet }: Below): void {
    const { show, run } = this;
    // On a mission, the sky is a present for something you did. After that, it goes on by itself.
    const isWaiting = run !== undefined && !run.mission.isDone;
    const below = {
      isCalm: isQuiet && !(run?.isFlaring ?? false),
      isInDanger: run !== undefined && (run.isEscaping || run.guardian?.isAwake === true),
      isStarHigh: this.world.star().y < HIGH_ENOUGH,
    };
    const begins = show.update(seconds, below, isWaiting);
    if (begins) {
      this.sung = 0;
      if (begins === 'shower') run?.meteors.begin();
      if (show.seen[begins] === 1) this.think(begins === 'shower' && run ? CATCH : THOUGHTS[begins]);
    }
    if (run) {
      run.isSkyBusy = show.kind !== undefined;
      run.meteors.isRaining = show.isRaining;
    }
    this.letStonesSing();
  }

  /** Something wonderful happened down here, and the sky answers. */
  answer(kind: ShowKind): void {
    if (this.show.kind) return;
    this.show.begin(kind);
    this.sung = 0;
    if (kind === 'shower') this.run?.meteors.begin();
  }

  /** Moves the view back or forth. Call before the camera is placed. */
  stepBack(seconds: number, { walker, isAlarmed, isGliding }: Below): void {
    const isStanding = walker.standingOn !== null || isGliding;
    const wish = this.kit.isStill() ? NOTHING : this.wishAt(walker.x, isGliding);
    this.wide.update(seconds, wish, { isInDanger: isAlarmed, isStanding });
    this.rig.back = this.wide.back;
    this.rig.up = this.wide.up;
  }

  /** Everything that moves, every frame. */
  draw(moment: Moment): void {
    const { show, night, dusk } = this;
    const { realityAmount } = this.kit.stage;
    night.dusk = dusk;
    this.deep.update(moment);
    this.crossing.update(show.crosser, show.passage, show.kind === 'crossing' ? dusk : dusk * FAINT_CORONA);
    night.missing = this.crossing.covered * realityAmount;
    this.rain.update(moment.seconds, this.rainStrength);
  }

  /** The name tag of the planet in front of the star. */
  labels(): WorldLabel[] {
    const { spot } = this.crossing;
    if (!spot) return [];
    return [{ id: 'crosser', text: `Planet ${this.show.crosser}`, tag: 'measured', x: spot.x, y: spot.y + spot.radius * 3.4 }];
  }

  /** The explorer wakes up somewhere else. */
  interrupt(): void {
    if (this.show.kind) this.show.end();
    this.wide.stop();
    this.rig.back = 0;
    this.rig.up = 0;
  }

  private wishAt(x: number, isGliding: boolean): Wish {
    const { kind, age } = this.show;
    if (kind === 'crossing' && age < SKY_SHOW.crossing.leaves) {
      // While Mira talks, her words need room below your feet. When she is done, the view looks up.
      return { back: WIDE_VIEW.crossing, up: this.run?.mission.isListening ? 0.15 : 1 };
    }
    if (kind === 'shower' && age < SKY_SHOW.shower.stops + 3) return { back: WIDE_VIEW.shower, up: 0.8 };
    // From a high place, there is more to see below you than above.
    return isGliding || isInside(this.plan.vistas, x) ? { back: WIDE_VIEW.vista, up: 0 } : NOTHING;
  }

  private get rainStrength(): number {
    const { kind, age } = this.show;
    if (kind !== 'shower') return 0;
    const { starts, stops } = SKY_SHOW.shower;
    // It begins with a few, and every few seconds a new wave of them comes.
    const wave = 0.65 + 0.35 * Math.sin(age * 0.95 - 2);
    return ramp(age, starts - 2, starts + 6) * (1 - ramp(age, stops, stops + 6)) * wave * (1 - this.kit.stage.realityAmount);
  }

  /** In the dark, every stone that is awake sings once, from the left to the right. */
  private letStonesSing(): void {
    const { after, every } = SKY_SHOW.stones;
    const { kind, age } = this.show;
    if (kind !== 'crossing' || age < after + this.sung * every) return;
    const { planet } = this.kit;
    const awake = planet.layout.stones.map((_, index) => index).filter((index) => this.app.save.stones.has(stoneId(planet, index)));
    const index = awake[this.sung];
    if (index === undefined) return;
    this.sung++;
    this.world.stones.sing(index);
    this.app.audio.singStone(index, false);
  }
}
