import type Phaser from 'phaser';
import { PulseArt } from '../art/adventure/pulseArt';
import { ShardArt } from '../art/adventure/shardArt';
import { StreamArt, type StreamPlace } from '../art/adventure/streamArt';
import type { PictureKit } from '../art/kit';
import { Pictures } from '../art/pictures';
import { Random } from '../art/random';
import { SingingStones } from '../art/singingStones';
import { floatingStone } from '../art/stones';
import type { Planet } from '../data/types';
import type { StreamPlan } from '../logic/flight/course';
import type { FlightEvent, FlightRun } from '../logic/flight/flightRun';
import { GLIDES_ON } from '../logic/flight/approach';
import type { Point } from '../logic/lens';
import { Stage } from '../surface/stage';
import { aim } from '../view';
import { CometArt } from './cometArt';
import { DustArt } from './dustArt';
import { JellyArt } from './jellyArt';
import { FLIGHT_LOOKS } from './looks';
import { RockArt } from './rockArt';
import { ShadeArt } from './shadeArt';
import { ShipArt } from './shipArt';
import { SpaceSky } from './spaceSky';

/** The singing stones between two legs. They float in the middle of the picture. */
const STONE = { width: 96, height: 310, lean: 18, lowest: 512 };
/** How far a hit shakes the picture, in pixels, and how quickly that ends. */
const SHAKE = { hit: 13, crash: 22, friction: 6.5, speed: 44 };
/** After a crash, the world glides on for a moment instead of standing still at once. */
const CRASH_FRICTION = 3.2;
/** The arrows of a stream begin and end outside of the picture. They fly faster than the ship is pushed. */
const STREAM = { top: -50, bottom: 770, hurry: 2.3 };

/** Everything you see during a flight, except for the words. */
export class FlightPicture {
  readonly stage: Stage;
  readonly sky: SpaceSky;
  /** Left edge of the view, measured along the way. */
  scrollX = 0;
  /** The middle of the ship on the screen. */
  ship: Point = { x: 0, y: 0 };

  private readonly kit: PictureKit;
  private readonly rocks: RockArt;
  private readonly comets: CometArt;
  private readonly jellies: JellyArt;
  private readonly streams: StreamArt;
  private readonly shade: ShadeArt;
  private readonly stones: SingingStones;
  private readonly shards: ShardArt;
  private readonly dust: DustArt;
  private readonly pulse: PulseArt;
  private readonly shipArt: ShipArt;
  private time = 0;
  private shaking = 0;
  /** Seconds since the crash, or since the arrival. */
  private overFor = 0;

  constructor(
    scene: Phaser.Scene,
    planet: Planet,
    private readonly run: FlightRun,
    isStill: () => boolean,
  ) {
    this.stage = new Stage(scene, isStill);
    this.kit = { scene, stage: this.stage, pictures: new Pictures(scene), isStill };
    const { kit } = this;
    const { course } = run;
    const look = FLIGHT_LOOKS[planet.terrain];
    this.rocks = new RockArt(kit, run.rocks.all, look);
    this.sky = new SpaceSky(kit, planet, this.rocks.crumbs);
    const star = () => this.sky.spot();
    this.stones = new SingingStones(kit, look.stone, look.song, new Random(`${planet.id} beacons`), {
      stones: course.beacons.map(({ x }) => ({ x: x - STONE.lean / 2, ...STONE })),
      footOf: () => STONE.lowest,
      shape: floatingStone,
    });
    this.jellies = new JellyArt(kit);
    this.streams = new StreamArt(kit, course.streams.map(placeOf));
    this.shards = new ShardArt(kit, course.shards, (index) => run.shardsTaken.has(index));
    this.dust = new DustArt(kit, this.rocks.crumbs, look.rock.layers[1]);
    this.shipArt = new ShipArt(kit, this.dust);
    this.comets = new CometArt(kit, star);
    this.pulse = new PulseArt(kit, run.pulseReach);
    this.shade = new ShadeArt(kit, run.rocks.all, run.flares, star);
    this.update(0, 0);
  }

  /** Something happened. This shows it. */
  show(event: FlightEvent): void {
    const { run, dust } = this;
    const here = { x: run.distance + run.ship.x, y: run.ship.y };
    switch (event.kind) {
      case 'hurt':
      case 'down':
        this.shaking = event.kind === 'down' ? SHAKE.crash : SHAKE.hit;
        dust.crash(here);
        break;
      case 'pulse':
        this.pulse.send(here.x, here.y);
        for (const rock of event.broken) dust.shatter(rock, rock.plan.radius, here);
        break;
      case 'near-miss':
        dust.graze(event.at);
        break;
      case 'shard':
        this.shards.take(event.index);
        break;
      case 'beacon':
        this.stones.sing(event.index);
        break;
      default:
    }
  }

  /** Back at the last stone, for another try. */
  restart(): void {
    this.shipArt.reset();
    this.shaking = 0;
    this.overFor = 0;
  }

  /**
   * Call every frame.
   *
   * @param seconds since the last frame. 0 while the game is paused
   * @param lead seconds since the last tick of the rules, for smooth movements
   */
  update(seconds: number, lead: number): void {
    const { run, stage, kit } = this;
    const { course, vitals, speed } = run;
    this.time += seconds;
    const isOver = vitals.isDown || run.hasArrived;
    this.overFor = isOver ? this.overFor + seconds : 0;
    // After the arrival it always glides just as far, so the planet always ends up in the same place.
    const friction = vitals.isDown ? CRASH_FRICTION : speed / GLIDES_ON;
    const keeps = Math.exp(-friction * this.overFor);
    const ahead = isOver ? 0 : lead;
    const distance = run.distance + speed * (ahead + (1 - keeps) / friction);
    this.scrollX = distance + run.lead;
    const { scrollX } = this;

    this.shaking *= Math.exp(-SHAKE.friction * seconds);
    const isShaking = this.shaking > 0.2 && !kit.isStill();
    const [shakeX, shakeY] = isShaking
      ? [Math.sin(this.time * SHAKE.speed) * 0.6, Math.cos(this.time * SHAKE.speed * 1.27)]
      : [0, 0];
    for (const camera of stage.cameras) aim(camera, scrollX + shakeX * this.shaking, shakeY * this.shaking);

    this.sky.update(seconds, distance, course.length, speed * keeps, (speed / course.speed) * keeps);
    this.rocks.update(distance, scrollX, ahead);
    // In front of the planet, nobody is in the way any more.
    const [swimming, flying] = run.hasArrived ? [[], []] : [run.jellies.swimming, run.comets.flying];
    this.jellies.update(swimming, run.ship, distance, speed, ahead);
    this.comets.update(flying, distance, scrollX, ahead, this.time);
    this.ship = this.shipArt.update(run, distance, scrollX, ahead, seconds, this.time);
    const moment = {
      seconds,
      time: this.time,
      scrollX,
      explorer: { x: scrollX + this.ship.x, y: this.ship.y, stepped: false },
    };
    this.stones.update(moment);
    this.streams.update(moment);
    this.shards.update(moment);
    this.dust.update(seconds);
    this.pulse.moveTo(moment.explorer.x, this.ship.y);
    this.pulse.update(moment);
    this.shade.update(seconds, this.time, scrollX);
    stage.update(seconds, this.ship);
  }
}

/** Where the arrows of a stream fly. */
function placeOf({ from, to, push }: StreamPlan): StreamPlace {
  const { top, bottom, hurry } = STREAM;
  const [start, end] = push < 0 ? [bottom, top] : [top, bottom];
  return { x: (from + to) / 2, width: to - from, from: start, to: end, speed: Math.abs(push) * hurry };
}
