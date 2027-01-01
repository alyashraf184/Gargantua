/** A short hint on the screen: which keys to press, and what they do. */
export interface Prompt {
  /** The keys to show, such as ['A', 'D']. */
  keys: string[];
  text: string;
  /** It teaches something that can wait. So it goes away again after a while. */
  isLesson?: true;
}

/** What the player has already tried since the game was opened. */
export interface Practice {
  walked: boolean;
  jumped: boolean;
  usedReality: boolean;
  usedPulse: boolean;
  usedJetpack: boolean;
  /** Jumped while a big gust blew. */
  rodeGust: boolean;
  /** Was carried up by rising air. */
  rodeRisingAir: boolean;
  /** Swam or flew down. */
  dived: boolean;
  /** Jumped out of the water. */
  leaped: boolean;
  /** Was carried by a golden path. */
  glided: boolean;
  /** Went from a golden path straight back onto a dream stone. */
  steppedIntoDream: boolean;
  /** Has picked up a shard, and a thing for a mission. */
  tookShard: boolean;
  tookItem: boolean;
  /** Has scanned something, and sat at a camp. */
  scanned: boolean;
  hadTea: boolean;
  /** Has floated away with a seed. */
  floated: boolean;
}

/** What is after the player right now. */
export type Peril =
  /** A flare is coming or already here, and you stand in the open. */
  | 'flare'
  /** The same, but you are well hidden. */
  | 'hidden-from-flare'
  /** The volcano is awake, and there is nothing above your head. */
  | 'eruption'
  | 'hidden-from-eruption'
  /** A storm of glass is coming or already here, and you fly in the open. */
  | 'glass'
  | 'hidden-from-glass'
  /** A creature is close and awake. */
  | 'creature'
  /** A guardian that nobody has calmed down yet. */
  | 'guardian'
  /** The one moment in which a pulse helps against a guardian. */
  | 'dizzy-guardian';

export interface Situation {
  /** Scans on all planets together. */
  totalScans: number;
  nearby: 'new-target' | 'known-target' | 'ship' | 'machine' | 'camp' | undefined;
  /** What holding the key does to the machine next to you. */
  machineHint?: string;
  /** What else helps with the thing to find next to you, such as a pulse or a jump. */
  errand?: Prompt;
  peril?: Peril;
  /** True in Reality View. A pulse only works in the imagined world. */
  isHonest?: boolean;
  hasJetpack?: boolean;
  /** The next big gust, if you could ride it from here. */
  gust?: 'coming' | 'here';
  isNearRisingAir?: boolean;
  /** True in a sky where the air carries you. */
  isFlying?: boolean;
  /** Undefined on land. */
  water?: {
    /** Close enough to the surface to jump out. */
    canLeap: boolean;
    /** The tank is almost empty, and there is no air here. */
    isAirLow: boolean;
  };
  /** True in front of a step that is too high to walk over. */
  isAtStep: boolean;
  /** False where you are so heavy that every jump is a small one. */
  canJumpHigher: boolean;
  isPlanetComplete: boolean;
  /** True while there is still a mission to finish. */
  hasMission?: boolean;
  /** True once the mission is done. Then nobody has to walk back to the ship. */
  canFlyHome?: boolean;
  /** True while you have to run. Nobody wants to scan or learn anything then. */
  isEscaping?: boolean;
  /** What the suit cannot take much longer. */
  weather?: 'heat' | 'cold';
  /** Standing on something imagined, Reality View would let you fall. */
  isOnDream?: boolean;
  /** A wall right ahead that is only a dream, and on which side of you it is. */
  wall?: 'left' | 'right';
  /** Something to pick up is right here. */
  treasure?: 'shard' | 'item';
  /** Seeds of a wishling fly around here. */
  seeds?: 'below' | 'here';
  /** Looking closely would show a golden path right here, or it carries you over a dream stone right now. */
  light?: 'shimmers' | 'above-dream';
}

/**
 * Somebody who comes back with a few scans knows these things already, so each
 * lesson is only given while the number of scans is in this range.
 */
const LESSONS = {
  basics: { from: 0, to: 2 },
  reality: { from: 2, to: 6 },
} as const;

/**
 * Picks the one hint that helps most right now. This is how the game teaches
 * its keys: one at a time, at the moment each of them becomes useful.
 */
export function choosePrompt(situation: Situation, practice: Practice): Prompt | null {
  return chooseHint(situation, practice).prompt;
}

/** What a hint is about. Messages wait for the first two, and lessons wait for messages. */
export type HintKind = 'danger' | 'handy' | 'lesson';

/** The same, together with how important it is. */
export function chooseHint(situation: Situation, practice: Practice): { kind: HintKind; prompt: Prompt | null } {
  const danger = dangerPrompt(situation);
  if (danger) return { kind: 'danger', prompt: danger };
  const handy = wallPrompt(situation) ?? handyPrompt(situation, practice) ?? seedPrompt(situation, practice) ?? lightPrompt(situation, practice);
  // Everybody starts next to the ship. That must not keep the first message waiting.
  if (handy) return { kind: situation.nearby === 'ship' ? 'lesson' : 'handy', prompt: handy };
  return { kind: 'lesson', prompt: lessonPrompt(situation, practice) };
}

/** Danger first. Everything else can wait. */
function dangerPrompt({ water, weather, isFlying, peril, isHonest }: Situation): Prompt | null {
  if (water?.isAirLow) {
    return isHonest
      ? { keys: ['R'], text: 'Those bubbles are only imagined. Switch back!' }
      : { keys: [], text: 'Quick! There is air in the bubbles, or at the top.' };
  }
  if (peril === 'flare') return { keys: [], text: 'A flare! Hide in the shade.' };
  if (weather === 'heat') return { keys: [], text: isFlying ? 'Too hot down here! Fly up.' : 'Too hot! Get into the shade.' };
  if (weather === 'cold') return { keys: [], text: 'Too cold! Find a warm place.' };
  if (peril === 'hidden-from-flare') return { keys: [], text: 'Good. Stay here until the light is gone.' };
  if (peril === 'eruption') {
    return { keys: [], text: isHonest ? 'It erupts! Find a roof.' : 'It erupts! Find a roof, or jump into a chimney.' };
  }
  if (peril === 'hidden-from-eruption') return { keys: [], text: 'Good. No stone can hit you here.' };
  if (peril === 'glass') return { keys: [], text: 'Glass! Fly behind something big, or dodge the lines.' };
  if (peril === 'hidden-from-glass') return { keys: [], text: 'Good. The glass cannot get you here.' };
  if (peril === 'dizzy-guardian') {
    return isHonest
      ? { keys: ['R'], text: 'It is dizzy. Switch back, then send a pulse!' }
      : { keys: ['F'], text: 'It is dizzy. Get close and send a pulse!' };
  }
  return peril === 'guardian' ? { keys: [], text: 'Dodge it until it gets dizzy.' } : null;
}

/** A wall that is not really there. Nobody should have to guess that, however often it happens. */
function wallPrompt({ wall, isHonest }: Situation): Prompt | null {
  if (!wall) return null;
  return isHonest
    ? { keys: [wall === 'left' ? 'A' : 'D'], text: 'Walk right through it' }
    : { keys: ['R'], text: 'This wall is only a dream. Look at the truth!' };
}

/** Two keys for one flight: first a jump, and then a hand that reaches for a seed. */
function seedPrompt({ seeds, isHonest, isEscaping }: Situation, { floated }: Practice): Prompt | null {
  if (!seeds || floated || isHonest || isEscaping) return null;
  return { keys: ['Space'], text: seeds === 'here' ? 'Now, again! Catch a seed.' : 'Jump into the seeds' };
}

/** What you can do right here. It comes before the lessons, because it is why you came. */
function handyPrompt({ nearby, machineHint, errand, isEscaping }: Situation, { scanned, hadTea }: Practice): Prompt | null {
  if (nearby === 'machine' && machineHint) return { keys: ['E'], text: machineHint };
  if (errand) return errand;
  if (isEscaping) return null;
  if (nearby === 'new-target') return { keys: ['E'], text: scanned ? 'Hold to scan' : 'Hold to scan. The world waits while you read.' };
  if (nearby === 'camp') return { keys: ['E'], text: hadTea ? 'Hold to sit down' : 'Hold to sit down. Nothing can hurt you here.' };
  return nearby === 'ship' ? { keys: ['E'], text: 'Hold to fly back to the star map' } : null;
}

/** Two worlds, and one key between them. Whoever has done it once knows how it works. */
function lightPrompt({ light, isHonest, isEscaping }: Situation, practice: Practice): Prompt | null {
  if (isEscaping) return null;
  if (light === 'shimmers' && !isHonest && !practice.glided) {
    return { keys: ['R'], text: 'Something shimmers here. Look closely!' };
  }
  return light === 'above-dream' && isHonest && !practice.steppedIntoDream
    ? { keys: ['R'], text: 'Switch back, and stand on the dream' }
    : null;
}

function lessonPrompt(situation: Situation, practice: Practice): Prompt | null {
  const { totalScans, nearby, peril, isHonest, hasJetpack, gust, isOnDream } = situation;
  const { water, isFlying, isAtStep, canJumpHigher, isPlanetComplete, hasMission, isEscaping } = situation;
  const isTimeFor = ({ from, to }: { from: number; to: number }): boolean =>
    totalScans >= from && totalScans <= to;

  if (peril === 'creature' && !practice.usedPulse && !isHonest) {
    return { keys: ['F'], text: 'Send out a pulse' };
  }
  if (peril === 'creature' && !practice.usedReality && !isOnDream) {
    return { keys: ['R'], text: 'Look at it honestly. It is only imagined.' };
  }
  if (isTimeFor(LESSONS.basics) && !practice.walked && !water) return { keys: ['A', 'D'], text: 'Walk' };
  if (situation.treasure === 'item' && !practice.tookItem) return { keys: [], text: 'There it is! Walk into it to take it.' };
  if (situation.treasure === 'shard' && !practice.tookShard) return { keys: [], text: 'Crystal shards! Collect them for the workshop.' };
  if (isFlying && !practice.dived) return { keys: ['Space', 'S'], text: 'Fly up and down', isLesson: true };
  if (water && !practice.dived) return { keys: ['Space', 'S'], text: 'Swim up and down', isLesson: true };
  if (water?.canLeap && !practice.leaped) return { keys: ['Space'], text: 'Jump out of the water', isLesson: true };
  if (gust && !practice.rodeGust) {
    return gust === 'coming'
      ? { keys: [], text: 'A big gust is coming. Get ready to jump!' }
      : { keys: ['Space'], text: 'Jump! The wind carries you.' };
  }
  if (situation.isNearRisingAir && !practice.rodeRisingAir && !isHonest) {
    return { keys: ['Space'], text: 'Jump into the rising air', isLesson: true };
  }
  if (isTimeFor(LESSONS.basics) && !practice.jumped && isAtStep) {
    return { keys: ['Space'], text: canJumpHigher ? 'Jump. Hold it to go higher.' : 'Jump' };
  }
  if (isEscaping) return null;
  if (hasJetpack && !practice.usedJetpack && !water && !isFlying) {
    return { keys: ['Space'], text: 'Press again in the air, and hold it to fly', isLesson: true };
  }
  if (isTimeFor(LESSONS.reality) && !practice.usedReality && !isOnDream) {
    return { keys: ['R'], text: 'See what is real here', isLesson: true };
  }
  if (nearby === 'known-target') return { keys: ['E'], text: 'Hold to read about it' };
  if (situation.canFlyHome) {
    const text = isPlanetComplete ? 'All done here. Fly home' : 'Fly home, or stay and explore';
    return { keys: ['Enter'], text, isLesson: true };
  }
  if (isPlanetComplete && !hasMission) {
    return { keys: [], text: 'All done here. Your ship is waiting.', isLesson: true };
  }
  return null;
}
