import type { ChasePlan, CreatureKind } from '../../data/adventure';
import type { Terrain } from '../terrain';
import type { Walker, WalkerBody } from '../walker';
import type { Creature, CreatureNews } from './creature';
import type { MissionNews } from './missionRun';
import type { Stage } from './rhythm';

/** What can take a heart away. */
export type Harm = CreatureKind | 'flare' | 'rock' | 'bomb' | 'glass' | 'weather' | 'time' | 'guardian' | 'lava' | ChasePlan['with'];

/** What a guardian does that can be seen, heard and felt. */
export type GuardianNews =
  | 'wakes'
  /** It gets ready. Watch out! */
  | 'warns'
  | 'leaps'
  | 'lands'
  | 'roars'
  /** Now is the moment for a pulse. */
  | 'dizzy'
  /** The pulse helped. It is a bit calmer now. */
  | 'calmer'
  /** It is not angry any more. */
  | 'calm';

/** Something that happened. The scene turns it into sounds, pictures and words. */
export type AdventureEvent =
  | { kind: 'hurt'; by: Harm }
  /** No hearts left. */
  | { kind: 'down'; by: Harm }
  | { kind: 'pulse'; stunned: number }
  | { kind: 'too-tired' }
  /** Reality View has used up all energy. */
  | { kind: 'energy-empty' }
  | { kind: 'shard'; index: number }
  /** From now on, this stone is where you wake up again. */
  | { kind: 'checkpoint'; stone: number }
  | { kind: 'creature'; what: CreatureNews; creature: Creature }
  | { kind: 'flare'; stage: Stage }
  | { kind: 'storm'; stage: Stage }
  | { kind: 'eruption'; stage: Stage }
  /** A storm of glass is coming, is here, or is over. */
  | { kind: 'glass'; stage: Stage }
  /** One line of glass starts to fly. */
  | { kind: 'glass-flies' }
  | { kind: 'impact'; x: number; y: number }
  /** A thin platform starts to crack, or falls down. */
  | { kind: 'brittle'; what: 'cracks' | 'breaks'; x: number; y: number }
  /** A geyser gets ready, goes off, or throws the explorer into the air. */
  | { kind: 'geyser'; what: 'bubbles' | 'sprays' | 'throws'; x: number }
  | { kind: 'guardian'; what: GuardianNews; x: number }
  /** Somebody catches a seed, or sits on a moth. Two of these in a row win a prize. */
  | { kind: 'toy'; what: 'float' | 'ride' | 'prize'; chain: number; x: number; y: number }
  /** A shard falls out of the sky, touches the ground, or is caught. */
  | { kind: 'meteor'; what: 'falls' | 'lands' | 'caught'; count: number; x: number; y: number }
  | { kind: 'mission'; news: MissionNews };

/** What one part of an adventure gets to know in every tick. */
export interface Tick {
  readonly seconds: number;
  readonly walker: Walker;
  readonly body: WalkerBody;
  readonly terrain: Terrain;
  /** True while Reality View is on. Then nothing imagined can hurt. */
  readonly isHonest: boolean;
  tell(event: AdventureEvent): void;
  /**
   * Takes a heart, if that is possible right now.
   *
   * @param fromX where it came from. The explorer flies to the other side.
   */
  hurt(by: Harm, fromX?: number): void;
}

/** One kind of danger. AdventureRun moves all of them forward together. */
export interface Part {
  step(tick: Tick): void;
  /** The explorer wakes up at a checkpoint. */
  reset(): void;
}
