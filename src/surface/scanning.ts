import type { GameAudio, Loop } from '../audio/gameAudio';
import { SCAN, SHIP, TEA } from '../config/tuning';
import { campOf } from '../data/camps';
import type { ScanTarget } from '../data/types';
import { ringInWorld, type ArtKit, type Moment, type ScreenSpot, type TargetView, type WorldArt } from '../art/kit';
import { DRAW_TARGET } from '../art/targets';
import { HoldToAct } from '../logic/holdToAct';
import type { Scans } from '../logic/progress';
import { findNearby, targetY, type Nearby } from '../logic/nearby';
import { heightOf, type Usable } from '../logic/adventure/missionRun';
import { Beacons } from './beacons';
import { ScanLight } from './scanLight';
import { ScanRing } from './scanRing';

const SHIP_ID = 'ship';
const MACHINE_ID = 'machine';
const CAMP_ID = 'camp';

/** The sign of a camp floats next to its pole, and not in front of the lamp. */
const CAMP_SIGN = { x: -18, y: 18 };

/** A machine of the mission, or a thing to turn, that can be used right now. */
export type Reachable = Nearby | { kind: 'machine'; machine: Usable };

/**
 * Everything the player can hold the scan key for: the targets, the ship, and
 * the machines of a mission.
 */
export class Scanning {
  /** What is within reach right now. */
  nearby: Reachable | undefined;
  /** Right after landing, nobody wants to leave again. The ship waits for its first walk. */
  private hasLeftShip: boolean;
  private readonly views = new Map<string, TargetView>();
  private readonly hold = new HoldToAct<string>(SCAN.emptySeconds);
  private readonly ring: ScanRing;
  private readonly beacons: Beacons;
  private readonly light: ScanLight;

  constructor(
    private readonly kit: ArtKit,
    world: WorldArt,
    private readonly audio: GameAudio,
    isArriving: boolean,
  ) {
    this.hasLeftShip = !isArriving;
    const { planet, terrain } = kit;
    const { shipX } = planet.layout;
    const shipY = terrain.groundY(shipX);
    const spots = planet.targets.map((target) => ({ target, x: target.x, y: targetY(target, terrain) }));
    for (const { target, x, y } of spots) {
      this.views.set(target.id, DRAW_TARGET[target.look]({ kit, target, x, y, world }));
    }
    this.views.set(SHIP_ID, { ring: ringInWorld(shipX, shipY - 54, 72) });
    const camp = campOf(planet.id);
    const campY = camp ? terrain.groundY(camp.x) : 0;
    if (camp) this.views.set(CAMP_ID, { ring: ringInWorld(camp.x, campY - 22, 62) });

    this.ring = new ScanRing(kit);
    this.light = new ScanLight(kit);
    this.beacons = new Beacons(kit, [
      { id: SHIP_ID, x: shipX, y: shipY - 60 },
      ...(camp ? [{ id: CAMP_ID, x: camp.x + CAMP_SIGN.x, y: campY + CAMP_SIGN.y }] : []),
      ...spots.map(({ target, x, y }) => ({ id: target.id, x, y })),
    ]);
  }

  /** How full the ring is, from 0 to 1. */
  get progress(): number {
    return this.hold.progress;
  }

  /**
   * @param machine the machine of the mission within reach. It comes first.
   * @param mayBoard false while somebody still has something to say
   * @param maySit false while something is after the player
   * @returns the thing whose ring has just been filled, if any.
   */
  act(
    seconds: number,
    spot: { x: number; y: number },
    isHeld: boolean,
    machine: Usable | undefined,
    scans: Scans,
    mayBoard = true,
    maySit = true,
  ): Reachable | undefined {
    const { planet, terrain } = this.kit;
    this.nearby = machine ? { kind: 'machine', machine } : findNearby(planet, terrain, spot.x, spot.y);
    this.hasLeftShip ||= this.nearby?.kind !== 'ship';
    const isWaiting = !this.hasLeftShip || !mayBoard;
    if (isWaiting && this.nearby?.kind === 'ship') this.nearby = undefined;
    if (!maySit && this.nearby?.kind === 'camp') this.nearby = undefined;
    if (machine) {
      const view = { ring: ringInWorld(machine.at.x, heightOf(machine.at, terrain) - 68, 78) };
      this.views.set(idOf(this.nearby) ?? MACHINE_ID, view);
    }
    const fillSeconds = this.fillSeconds(scans);
    const finished = this.hold.update(seconds, idOf(this.nearby), fillSeconds, isHeld);
    if (finished === undefined) return undefined;
    if (finished !== SHIP_ID && finished !== CAMP_ID) this.ring.celebrate();
    return this.nearby;
  }

  /**
   * How much the music may give away about the next discovery: 0 is far away,
   * 1 is next to it. In a few steps, because music does not need more.
   */
  hintFor(scans: Scans, x: number): number {
    const distances = this.kit.planet.targets
      .filter(({ id }) => !scans.has(id))
      .map((target) => Math.abs(target.x - x));
    const closeness = Math.max(0, 1 - Math.min(...distances) / SCAN.hintDistance);
    return Math.round(closeness * 5) / 5;
  }

  private fillSeconds(scans: Scans): number {
    const { nearby } = this;
    if (nearby?.kind === 'machine') return nearby.machine.seconds;
    if (nearby?.kind === 'ship') return SHIP.boardSeconds;
    if (nearby?.kind === 'camp') return TEA.holdSeconds;
    return nearby && scans.has(nearby.target.id) ? SCAN.readSeconds : SCAN.seconds;
  }

  /** A hit empties the ring. */
  interrupt(): void {
    this.hold.interrupt();
  }

  /** The player turns to something else, so the ring goes away. */
  letGo(): void {
    this.nearby = undefined;
  }

  /**
   * @param isWanted whether something should have a floating sign above it
   * @param isPaused true while a window is open, so nobody is scanning
   */
  draw(
    moment: Moment,
    isWanted: (id: ScanTarget['id'] | typeof SHIP_ID | typeof CAMP_ID) => boolean,
    isPaused: boolean,
  ): void {
    const near = idOf(this.nearby);
    for (const target of this.kit.planet.targets) {
      const view = this.views.get(target.id);
      const distance = Math.abs(target.x - moment.explorer.x);
      const closeness = Math.max(0, 1 - distance / SCAN.noticeDistance);
      view?.update?.(moment, closeness);
      if (view?.sound) {
        const { loop, strength } = view.sound;
        this.audio.setLoop(loop, closeness * (strength?.() ?? 1));
      }
    }
    this.audio.setLoop('scan', isPaused ? 0 : this.progress);
    this.beacons.update(moment, (id) => id !== near && isWanted(id));
    const shown = near === undefined ? undefined : this.spotOf(near, moment);
    const { nearby } = this;
    const isReadable = nearby?.kind === 'target' || (nearby?.kind === 'machine' && nearby.machine.hands === 'read');
    const isReading = isReadable && this.progress > 0 && !isPaused;
    this.light.update(moment, isReading ? shown : undefined);
    this.ring.update(moment.seconds, moment.time, shown, this.progress);
  }

  /** Where a target is on the screen. */
  spotOf(id: string, moment: Moment): ScreenSpot | undefined {
    return this.views.get(id)?.ring(moment);
  }

  /** Stops every sound that belongs to a target. */
  silence(): void {
    const loops = new Set<Loop>(['scan']);
    for (const { sound } of this.views.values()) if (sound) loops.add(sound.loop);
    for (const loop of loops) this.audio.setLoop(loop, 0);
  }
}

function idOf(nearby: Reachable | undefined): string | undefined {
  if (nearby?.kind === 'target') return nearby.target.id;
  // Two mirrors next to each other are two things. The ring has to begin anew.
  return nearby?.kind === 'machine' ? `${MACHINE_ID}-${nearby.machine.item ?? 'step'}` : nearby?.kind;
}
