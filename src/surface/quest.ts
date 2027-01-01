import type { ArtKit, Moment, WorldArt } from '../art/kit';
import type { AdventureSound } from '../audio/gameAudio';
import { VIEW } from '../config/tuning';
import { BODY, METEORS, SEED } from '../config/adventureTuning';
import type { Adventure, ChasePlan, CreatureKind, ItemLook, MachineLook, MissionStep } from '../data/adventure';
import { campOf } from '../data/camps';
import { PLANETS } from '../data/planets';
import { MESSAGES, messageOf } from '../data/story';
import { AdventureRun } from '../logic/adventure/adventureRun';
import type { Creature, CreatureNews } from '../logic/adventure/creature';
import type { AdventureEvent, GuardianNews, Harm } from '../logic/adventure/events';
import { gearOf } from '../logic/adventure/gear';
import { heightOf, type MissionNews } from '../logic/adventure/missionRun';
import { isInDanger, perilAt } from '../logic/adventure/peril';
import { medalsOf, namesFor } from '../logic/adventure/medals';
import { chainShardId, itemId, meteorShardId, meteorShardsFound, missionProgress, shardId, shardsFound, stepId } from '../logic/adventure/saved';
import { ShardRow } from '../logic/adventure/shardRow';
import { goBack, lightsOn, listen, type Goal } from '../logic/goal';
import type { MessageQueue } from '../logic/messageQueue';
import type { Peril, Prompt } from '../logic/prompts';
import type { ShowKind } from '../logic/skyShow';
import { stoneId } from '../logic/stones';
import type { Walker } from '../logic/walker';
import type { Services } from '../services';
import type { Obstacle } from '../ui/obstacles';
import { showMissionDone } from '../ui/missionDone';
import { RadioBox, readingSeconds } from '../ui/radioBox';
import type { Pointer } from '../ui/goalArrow';
import type { SurfaceHud } from '../ui/surfaceHud';
import { onScreen } from '../view';
import type { WorldLabel } from '../ui/worldLabels';
import type { LimaCall } from './limaCall';
import { nameTags } from './nameTags';
import { NOWHERE, pointTo } from './pointing';
import { QuestArt } from './questArt';

/** The first message comes after the name of the planet has gone away. */
const FIRST_RADIO_SECONDS = 3.4;
const RADIO_SECONDS = 0.9;
const MELTED = 'All melted! Get new ones, and run.';
/** The dangerous music goes on for a moment after the danger is gone. */
const ALARM_SECONDS = 2.5;
/** Nobody hears what happens farther away than this. */
const EARSHOT = 760;
/** The noise of a wall that comes after you gets louder in this many steps. */
const CHASE_STEPS = 12;
/** How far above a goal its sign has to be. */
const SIGNS = { machine: 175, item: 95, guardian: 230, ship: 160 };
/** This close to a bell, it helps to know that you have to jump. */
const BELL_IS_NEAR = 130;
/** And this close to something that you can take. */
const TREASURE_IS_NEAR = 150;
/** How much the ground trembles when the volcano wakes up, and again when it erupts. */
const ERUPTION_SHAKES = 0.4;
/** The roar of a volcano, compared with that of a wall right behind you. */
const ERUPTION_ROARS = 0.3;
/** After this many links, a chain does not sound any higher. */
const HIGHEST_LINK = 4;
const PRIZE_SPARKS = 18;
const METEOR_SPARKS = 12;
/** A machine that wakes up throws its crystals from up here. */
const MACHINE_SPARKS_ABOVE = 34;
/** A falling shard is only a whisper, compared with a moth that dives past you. */
const METEOR_LOUDNESS = 0.4;
/** The jetpack is a small engine, much quieter than the one of the ship. */
const JET_LOUDNESS = 0.4;

/** What stands next to the arrow that points to the next goal. */
const GOAL_WORDS: Readonly<Record<MachineLook | ItemLook, string>> = {
  'weather-station': 'Station',
  'power-cell': 'Power cell',
  antenna: 'Antenna',
  telescope: 'Telescope',
  mirror: 'Mirror',
  pump: 'Pump',
  'cooling-cell': 'Cooling cell',
  windmill: 'Windmill',
  blade: 'Blade',
  lighthouse: 'Lighthouse',
  lamp: 'Lamp',
  sunshade: 'Sunshade',
  foil: 'Sail',
  'bell-tower': 'Bell tower',
  bell: 'Bell',
  seismograph: 'Machine',
  horn: 'Horn',
  'wind-meter': 'Wind meter',
  cup: 'Wind cup',
};

/** Not everybody warns you. The jellies just float around. */
const WARNINGS: Readonly<Partial<Record<CreatureKind, AdventureSound>>> = {
  wishling: 'wishling-warning',
  moth: 'moth-warning',
  skater: 'skater-warning',
  leaper: 'leaper-warning',
  tumbler: 'tumbler-warning',
  eel: 'eel-warning',
};

/** The moment when a wall starts to come after you. */
const CHASE_BEGINS: Readonly<Record<ChasePlan['with'], AdventureSound>> = {
  frost: 'frost-warning',
  ash: 'rumble',
  squall: 'glass-storm',
};

/** What a guardian sounds like, how much the ground shakes, and how much dust there is. */
const GUARDIAN_NEWS: Readonly<Record<GuardianNews, { sound: AdventureSound; shaking?: number; dust?: number }>> = {
  wakes: { sound: 'guardian-wakes', shaking: 0.35, dust: 0.6 },
  warns: { sound: 'guardian-warning' },
  leaps: { sound: 'swoosh', dust: 0.8 },
  lands: { sound: 'impact', shaking: 0.9, dust: 1 },
  roars: { sound: 'guardian-roars', shaking: 0.45 },
  dizzy: { sound: 'stun' },
  calmer: { sound: 'guardian-calmer' },
  calm: { sound: 'guardian-calm' },
};

/** What the scene has to deal with itself. */
export interface QuestNews {
  isHurt: boolean;
  /** What the sky does now, because of something that happened down here. */
  sky: ShowKind | undefined;
  /** The mission was finished in this very moment. */
  isWon: boolean;
  /** Something heavy hit the ground nearby, from 0 to 1. */
  shaking: number;
  /** A pulse was sent in this very moment. */
  hasPulsed: boolean;
  /** The hands have just taken something, or they touch a stone that wakes up. */
  touched?: 'grab' | 'reach';
  isEnergyEmpty: boolean;
  /** No hearts left, and why. */
  down: Harm | undefined;
}

/**
 * The adventure on one planet, as the player gets to know it. The rules are in
 * logic/adventure. Here they meet pictures, sounds, words and the saved game.
 */
export class Quest {
  readonly run: AdventureRun;
  private readonly art: QuestArt;
  private readonly app: Services;
  private readonly radioBox: RadioBox;
  /** The latest picture, to find out where something is on the screen. */
  private view: Moment | undefined;
  /** The next message, and the seconds until it is sent. */
  private radio: { text: string; in: number; isUrgent?: boolean } | undefined;
  /** The last thing the ship said, for the pause menu. */
  lastRadio: string | undefined;
  private readonly shardRow = new ShardRow();
  private alarm = 0;
  private wasJetting = false;
  private facing: -1 | 1 = 1;
  /** The suit cannot take much more. The scene knows. */
  isUncomfortable = false;
  /** Somebody drinks tea. The danger has to wait, and it does. */
  isAtTea = false;
  /** How often something hurt on this visit. */
  private hits = 0;
  /** What has happened on this visit that may need an explanation. */
  hasWokenStone = false;
  isTired = false;
  hasTaken: 'shard' | 'item' | undefined;
  /** Seconds since the mission began. It stands still while a window is open. */
  private playedFor = 0;
  /** Only a mission from its first step to its last can win a medal. */
  private readonly isInOneGo: boolean;
  private hideResult: (() => void) | undefined;
  /** What took the last heart. Stays until the explorer is awake again. */
  private fallenTo: Harm | undefined;

  constructor(
    private readonly kit: ArtKit,
    private readonly adventure: Adventure,
    private readonly world: WorldArt,
    private readonly hud: SurfaceHud,
    app: Services,
    /** The mission was finished before, and somebody wants to play it once more. */
    private readonly isAgain: boolean,
    private readonly messages: MessageQueue,
    private readonly lima: LimaCall,
  ) {
    this.app = app;
    const { planet, terrain } = kit;
    const { save } = app;
    const taken = shardsFound(planet, adventure, save.shards);
    const { stones } = planet.layout;
    const progress = isAgain ? { stepsDone: 0, items: [] } : missionProgress(planet, adventure, save.steps);
    this.isInOneGo = progress.stepsDone === 0 && progress.items.length === 0;
    this.run = new AdventureRun(adventure, planet.layout, terrain, {
      taken,
      gear: gearOf(save.upgrades),
      campX: campOf(planet.id)?.x,
      awake: stones.map((_, index) => index).filter((index) => save.stones.has(stoneId(planet, index))),
      ...progress,
    });

    const { run } = this;
    this.art = new QuestArt(kit, adventure, run, world, () => this.facing);
    this.radioBox = new RadioBox(app);
    hud.showVitals(run.vitals.mostHearts);
    hud.setShards(run.taken.size, adventure.shards.length);
    const radio = run.mission.step?.radio;
    if (radio) this.radio = { text: radio, in: FIRST_RADIO_SECONDS };
  }

  get wasHurt(): boolean {
    return this.hits > 0;
  }

  /** Something to pick up, right next to somebody at this place. */
  treasureAt(x: number, y: number): 'shard' | 'item' | undefined {
    const { mission, taken } = this.run;
    const isNear = (it: { x: number; y: number }): boolean => Math.abs(it.x - x) < TREASURE_IS_NEAR && Math.abs(it.y - y) < TREASURE_IS_NEAR;
    if (!mission.way && mission.wanted.some(({ index }) => isNear(mission.placeOf(index)))) return 'item';
    const { terrain } = this.kit;
    return this.adventure.shards.some((it, i) => !taken.has(i) && isNear({ x: it.x, y: heightOf(it, terrain) })) ? 'shard' : undefined;
  }

  /** Are there seeds in the air that somebody at this place could catch? */
  seedsAt({ x, y, standingOn }: Walker): 'below' | 'here' | undefined {
    const { toys, creatures } = this.run;
    if (toys.isFloating) return undefined;
    if (standingOn === null) return toys.hasSeedAt({ x, y }) ? 'here' : undefined;
    return creatures.some((it) => it.kind === 'wishling' && it.stunnedFor > 1 && Math.abs(it.x - x) < SEED.reach) ? 'below' : undefined;
  }

  /** True while something is after the player, and for a moment longer. */
  get isAlarmed(): boolean {
    return this.alarm > 0;
  }

  /** What the player should be told about first. */
  perilAt(x: number, y: number): Peril | undefined {
    return perilAt(this.run, x, y);
  }

  /** Reality View would let somebody fall who stands on something imagined. */
  isOnDream({ standingOn }: Walker): boolean {
    return typeof standingOn === 'number' && this.run.isImagined(standingOn);
  }

  /** Call after every step of the explorer, to react to what happened. */
  react(seconds: number, walker: Walker): QuestNews {
    const news: QuestNews = { isHurt: false, sky: undefined, isWon: false, shaking: 0, hasPulsed: false, isEnergyEmpty: false, down: undefined };
    this.shardRow.step(seconds);
    if (!this.run.mission.isDone) this.playedFor += seconds;
    this.facing = walker.facing;
    const isAlarming = isInDanger(this.run, walker.x, walker.y);
    this.alarm = isAlarming ? ALARM_SECONDS : Math.max(0, this.alarm - seconds);
    for (const event of this.run.takeEvents()) this.handle(event, walker, news);
    news.down = this.fallenTo;
    this.run.isLimaTalking = this.isTalking || this.isAtTea;
    this.sendRadio(seconds);
    return news;
  }

  /** Awake again at a checkpoint. */
  restart(): void {
    this.run.restart();
    this.fallenTo = undefined;
    this.alarm = 0;
  }

  destroy(): void {
    this.radioBox.destroy();
    this.hideResult?.();
    // Calm mode builds the same planet again, so nobody else would switch these off.
    this.app.audio.setLoop('avalanche', 0);
    this.hearJetpack(false);
  }

  /**
   * Everything that moves by itself, and the boxes on the screen.
   *
   * @param isPaused true while a window is open
   */
  draw(moment: Moment, isPaused: boolean): void {
    this.view = moment;
    this.art.update(moment);
    this.hearJetpack(this.run.isJetting && !isPaused);
    this.hearChase(moment.explorer.x, isPaused);
    const { vitals } = this.run;
    this.hud.setVitals(vitals.hearts, vitals.energy / vitals.mostEnergy);
  }

  /** What to do right now. */
  goalFrom({ x, y }: { x: number; y: number }): Goal {
    const { mission } = this.run;
    const { step, left, meltsIn } = mission;
    const { title } = mission.mission;
    if (this.isCelebrating) return { about: title, text: 'Done!', isSoft: true };
    if (mission.isListening || this.lima.isOn) return listen(this.app.save.steps);
    if (!step) return { ...goBack(this.app.save.steps), step: mission.done };
    const loudness = mission.loudnessAt(x, y);
    return { about: title, text: step.text, found: this.found, left: left ?? meltsIn, loudness, step: mission.done };
  }

  /** True while Lima talks, or the big words at the end of a mission are on the screen. Nobody flies away then. */
  get isTalking(): boolean {
    return this.isCelebrating || this.lima.isOn;
  }

  /** Somebody wants to go on: the big words go away, or Lima says her next line. */
  next(): void {
    if (this.hideResult) {
      this.hideResult();
      this.hideResult = undefined;
      this.callLima();
      return;
    }
    this.run.mission.hurry(this.lima.next());
  }

  /** Some things need more than a walk. */
  errandAt(x: number, y: number): Prompt | undefined {
    const { mission, gear, vitals } = this.run;
    const { way } = mission;
    if (way?.is === 'folded' && mission.foldedAt(x, y, gear.pulse.reach) !== undefined && vitals.energy > 0) {
      return { keys: ['F'], text: way.hint };
    }
    if (way?.is !== 'hanging') return undefined;
    const spots = mission.wanted.map(({ index }) => mission.placeOf(index));
    const isNear = spots.some((it) => Math.hypot(it.x - x, it.y - y) < BELL_IS_NEAR);
    return isNear ? { keys: ['Space'], text: way.hint } : undefined;
  }

  /** Nobody makes tea while something hunts them, or while something in their hands is melting. */
  get maySit(): boolean {
    const { mission } = this.run;
    return !this.isAlarmed && !this.isTalking && !mission.isEscaping && !mission.isListening && mission.meltsIn === undefined;
  }

  /** For the pause menu. */
  get shardWords(): string {
    return `${this.run.taken.size} of ${this.adventure.shards.length} shards`;
  }

  /** True while the big words at the end of a mission are on the screen. */
  get isCelebrating(): boolean {
    return this.hideResult !== undefined;
  }

  /** What no name tag should cover. */
  get boxes(): Obstacle[] {
    return [this.radioBox];
  }

  /** The name tags of everything imagined here, for Reality View. */
  labels(moment: Moment): WorldLabel[] {
    const { planet, terrain } = this.kit;
    return nameTags(this.run, planet, terrain, moment);
  }

  /** How far the current step has come, if it can be counted. */
  private get found(): { count: number; total: number } | undefined {
    const { mission, guardian } = this.run;
    const { step, collected } = mission;
    if (step?.do === 'collect') return { count: collected.size, total: step.spots.length };
    if (step?.do === 'calm' && guardian) return { count: guardian.calmed, total: guardian.pulsesNeeded };
    return undefined;
  }

  private handle(event: AdventureEvent, walker: { x: number; y: number }, news: QuestNews): void {
    const { audio, save } = this.app;
    const { planet } = this.kit;
    switch (event.kind) {
      case 'hurt':
        audio.play('hurt');
        this.hits++;
        this.hud.hit();
        news.isHurt = true;
        break;
      case 'down':
        this.fallenTo = event.by;
        this.hits++;
        this.hud.hit();
        break;
      case 'pulse':
        news.hasPulsed = true;
        audio.play('pulse');
        if (event.stunned > 0) audio.play('stun');
        if (this.run.creatures.some((it) => it.kind === 'wishling' && it.stunnedFor > 0 && it.since < 0.05)) audio.play('seeds', { strength: 0.3 });
        this.art.pulse.send(walker.x, walker.y - BODY.height / 2);
        break;
      case 'too-tired':
        this.isTired = true;
        audio.play('too-tired');
        this.hud.refuse();
        break;
      case 'energy-empty':
        news.isEnergyEmpty = true;
        break;
      case 'shard':
        this.hasTaken = 'shard';
        news.touched ??= 'grab';
        save.addShard(shardId(planet.id, event.index));
        this.takeShard(event.index);
        break;
      case 'checkpoint':
        // The stone sings. Only the very first one needs an explanation. See logic/lessons.ts.
        this.hasWokenStone = true;
        news.touched = 'reach';
        break;
      case 'creature':
        this.hearCreature(event.what, event.creature, walker.x);
        break;
      case 'flare':
        if (event.stage === 'warning') audio.play('siren');
        if (event.stage === 'here') audio.play('flare');
        break;
      case 'storm':
        if (event.stage === 'warning') audio.play('gust-warning');
        if (event.stage === 'here') audio.play('gust');
        break;
      case 'glass':
        if (event.stage === 'warning') audio.play('glass-warning');
        if (event.stage === 'here') audio.play('glass-storm');
        break;
      case 'glass-flies':
        audio.play('glass-flies');
        break;
      case 'eruption':
        if (event.stage === 'warning') audio.play('rumble');
        if (event.stage === 'here') audio.play('eruption');
        if (event.stage !== 'quiet') news.shaking = Math.max(news.shaking, ERUPTION_SHAKES);
        break;
      case 'impact': {
        const strength = this.closeness(event.x, walker.x);
        this.art.skyfall.land(event.x, event.y);
        if (strength > 0) audio.play('impact', { strength, ...this.heardFrom(event.x, walker.x) });
        news.shaking = Math.max(news.shaking, strength * 0.7);
        break;
      }
      case 'brittle':
        audio.play(event.what === 'cracks' ? 'crack' : 'break');
        if (event.what === 'breaks') this.art.brittle.break(event.x, event.y);
        break;
      case 'geyser': {
        const strength = this.closeness(event.x, walker.x);
        if (event.what === 'throws') audio.play('lift');
        else if (strength > 0) {
          const sound = event.what === 'bubbles' ? 'geyser-bubbles' : 'geyser-spray';
          audio.play(sound, { strength, ...this.heardFrom(event.x, walker.x) });
        }
        break;
      }
      case 'guardian':
        this.hearGuardian(event.what, event.x, walker.x, news);
        break;
      case 'toy':
        this.play(event.what, event.chain, event);
        break;
      case 'meteor':
        this.hearMeteor(event.what, event.count, event, walker.x);
        break;
      case 'mission':
        this.goOn(event.news, news);
        if (event.news.kind === 'item') {
          news.touched ??= 'grab';
          this.sparkle(event.news, 9);
        }
        break;
    }
  }

  /** Fun with dizzy creatures. You can hear how long the chain is, so nothing has to count it on the screen. */
  private play(what: 'float' | 'ride' | 'prize', chain: number, { x, y }: { x: number; y: number }): void {
    const { audio, save } = this.app;
    if (what === 'prize') {
      const name = chainShardId(this.kit.planet.id);
      // There is only one shard to win. After that, a long chain is as good as a rest.
      if (save.shards.has(name)) this.run.vitals.mend();
      else save.addShard(name);
      audio.play('shard', { strength: 1 });
      this.sparkle({ x, y }, PRIZE_SPARKS);
      return;
    }
    audio.play('lift');
    if (what === 'float') audio.play('seeds', { strength: Math.min(1, (chain - 1) / (HIGHEST_LINK - 1)) });
    else this.world.puffs.burst(x, y, 0.5);
  }

  /** Every shard that was caught out of the sky sounds one step higher, so the player plays a little melody. */
  private hearMeteor(what: 'falls' | 'lands' | 'caught', count: number, { x, y }: { x: number; y: number }, explorerX: number): void {
    const { audio, save } = this.app;
    if (what === 'falls') {
      const { side, nearness } = this.heardFrom(x, explorerX);
      audio.play('swoosh', { side, nearness: nearness * METEOR_LOUDNESS });
    } else if (what === 'lands') {
      this.world.puffs.burst(x, y + METEORS.rests, 0.3);
    } else {
      audio.play('shard', { strength: Math.min(1, (count - 1) / (METEORS.highest - 1)) });
      this.sparkle({ x, y: y + 16 }, METEOR_SPARKS);
      const { id } = this.kit.planet;
      const index = meteorShardsFound(id, save.shards);
      if (index < METEORS.prizes) save.addShard(meteorShardId(id, index));
      else if (count % METEORS.mendsEvery === 0) this.run.vitals.mend();
    }
  }

  private hearGuardian(what: GuardianNews, x: number, explorerX: number, news: QuestNews): void {
    const { sound, shaking = 0, dust = 0 } = GUARDIAN_NEWS[what];
    const strength = this.closeness(x, explorerX);
    if (strength === 0) return;
    this.app.audio.play(sound, { strength, ...this.heardFrom(x, explorerX) });
    news.shaking = Math.max(news.shaking, shaking * strength);
    if (dust > 0) this.art.guardian?.shake(dust);
  }

  private takeShard(index: number): void {
    const { run, adventure } = this;
    this.app.audio.play('shard', { strength: this.shardRow.next() });
    this.art.shards.take(index);
    const { x, y } = adventure.shards[index];
    const height = y ?? this.kit.terrain.groundY(x);
    const from = this.view ? onScreen(this.view, x, height - 26) : { x: VIEW.width / 2, y: VIEW.height / 2 };
    this.hud.catchShard(from, run.taken.size, adventure.shards.length);
  }

  private hearCreature(what: CreatureNews, creature: Creature, x: number): void {
    const { audio } = this.app;
    const { puffs } = this.world;
    if (this.closeness(creature.x, x) === 0) return;
    const ground = this.kit.terrain.groundY(creature.x);
    const warning = WARNINGS[creature.kind];
    const spot = this.heardFrom(creature.x, x);
    if (what === 'warns' && warning) audio.play(warning, spot);
    if (what === 'strikes') audio.play(creature.kind === 'wishling' ? 'wishling-burst' : 'swoosh', spot);
    if (what === 'lands') audio.play('impact', { strength: 0.15, ...spot });
    if (creature.kind === 'wishling') {
      if (what === 'notices') audio.play('wishling-wakes', spot);
      if (what === 'notices' || what === 'hides') puffs.burst(creature.x, ground, 0.25);
    }
    if (creature.kind === 'moth' && what === 'lands') puffs.burst(creature.x, ground, 0.4);
  }

  private goOn(news: MissionNews, quest: QuestNews): void {
    const { audio, save } = this.app;
    const { planet } = this.kit;
    const { mission } = this.run;
    if (news.kind === 'late') return;
    if (news.kind === 'item') {
      this.hasTaken = 'item';
      audio.play('item');
      // Whatever melts is gone when you leave.
      if (!this.isAgain && mission.way?.is !== 'melting') save.finishStep(itemId(planet.id, mission.done, news.index));
      return;
    }
    if (news.kind === 'melted') {
      audio.play('splash');
      this.radio = { text: MELTED, in: RADIO_SECONDS, isUrgent: true };
      return;
    }
    if (news.kind === 'heard') {
      const radio = mission.step?.radio;
      if (radio) this.radio = { text: radio, in: RADIO_SECONDS };
      return;
    }
    if (!this.isAgain) save.finishStep(stepId(planet.id, mission.done - 1));
    const { next } = news;
    if (!next) {
      quest.isWon = true;
      quest.sky = 'shower';
      this.celebrate();
      return;
    }
    audio.play('mission-step');
    if (next.hears) {
      quest.sky = 'crossing';
      this.lima.begin(next.hears);
      return;
    }
    const last = mission.mission.steps[mission.done - 1];
    if (last.do === 'collect') quest.touched ??= 'grab';
    if (last.do === 'use') this.sparkle({ x: last.at.x, y: heightOf(last.at, this.kit.terrain) - MACHINE_SPARKS_ABOVE }, PRIZE_SPARKS);
    if (last.do === 'use' && last.look === 'lighthouse') audio.play('lighthouse');
    // Before an escape or a guardian, the message is about the danger. It cannot wait.
    const isUrgent = next.do === 'reach' || next.do === 'calm';
    if (next.radio) this.radio = { text: next.radio, in: RADIO_SECONDS, isUrgent };
    if (next.do !== 'reach') return;
    if (next.skyfall || next.flood) audio.play('rumble');
    if (next.skyfall || next.flood || next.gale) audio.play('siren');
    if (next.gale) audio.play('gust');
    if (next.sail) audio.play('siren');
    if (next.chase) audio.play(CHASE_BEGINS[next.chase.with]);
  }

  /** Small stars around the explorer, for everything that went well. */
  sparkle({ x, y }: { x: number; y: number }, count: number): void {
    this.art.sparkles.sparkle(x, y - 50, count);
  }

  /** The mission is done, and everybody should see it. */
  private celebrate(): void {
    const { audio, save } = this.app;
    const { planet } = this.kit;
    const { title, reward, swift } = this.run.mission.mission;
    audio.play('mission-done');
    const { hits, playedFor: seconds } = this;
    const before = medalsOf(planet, this.adventure, save);
    const names = this.isInOneGo ? namesFor(planet, this.adventure, { hits, seconds }, save.steps) : [];
    for (const name of names) save.finishStep(name);
    const medals = medalsOf(planet, this.adventure, save);
    this.run.vitals.refill();
    const row = new ShardRow();
    this.hideResult = showMissionDone(
      this.app,
      {
        title,
        praise: praiseFor(hits),
        reward: this.isAgain ? 0 : reward,
        medals,
        fresh: new Set([...medals].filter((medal) => !before.has(medal))),
        swift,
        ...(this.isInOneGo && { seconds }),
      },
      () => audio.play('shard', { strength: row.next() }),
      () => {
        this.hideResult = undefined;
        this.callLima();
      },
    );
  }

  /** Her machine works again. So it plays what she left here, and one more light goes on. */
  private callLima(): void {
    const { save } = this.app;
    const { id } = this.kit.planet;
    const { said, ship } = messageOf(id);
    const fresh = MESSAGES.findIndex(({ planetId }) => planetId === id);
    const on = new Set([...lightsOn(PLANETS, save, false), fresh]);
    this.lima.begin(said, { on, ...(!this.isAgain && { fresh }) }, () => {
      if (ship) this.radio = { text: ship, in: RADIO_SECONDS };
    });
  }

  /** Only changes matter here, because the ship uses the same sound for its takeoff. */
  private hearJetpack(isOn: boolean): void {
    if (isOn === this.wasJetting) return;
    this.wasJetting = isOn;
    this.app.audio.setLoop('thruster', isOn ? JET_LOUDNESS : 0);
  }

  /** The closer the wall behind you, the louder it is. A volcano is loud everywhere. */
  private hearChase(x: number, isPaused: boolean): void {
    const { front } = this.run.chase;
    const roar = this.run.volcano?.stage === 'here' ? ERUPTION_ROARS : 0;
    const wall = front === undefined ? 0 : Math.max(0.15, 1 - (x - front) / EARSHOT);
    const level = isPaused ? 0 : Math.max(roar, wall);
    this.app.audio.setLoop('avalanche', Math.round(level * CHASE_STEPS) / CHASE_STEPS);
  }

  private sendRadio(seconds: number): void {
    const { radio } = this;
    if (!radio) return;
    radio.in -= seconds;
    if (radio.in > 0) return;
    this.radio = undefined;
    const { text, isUrgent = false } = radio;
    this.lastRadio = text;
    this.messages.add({
      from: 'radio',
      seconds: readingSeconds(text),
      // It belongs to the mission, so it waits until the next one replaces it.
      patience: Infinity,
      isUrgent,
      show: (isAgain) => {
        if (!isAgain) this.app.audio.play('radio');
        this.radioBox.show(text);
      },
      hide: () => this.radioBox.hide(),
    });
  }

  /** Points to a place to hide if there is a reason to, and to the goal of the mission otherwise. */
  wayFor(moment: Moment): Pointer {
    const { x, y } = moment.explorer;
    const { run } = this;
    const { mission } = run;
    const peril = this.perilAt(x, y);
    const hazard = this.kit.planet.hazard.kind;
    if (this.isUncomfortable && !this.kit.terrain.sky) {
      const way = run.wayToComfort(x);
      const word = hazard === 'cold' ? 'Warmth' : 'Shade';
      return { side: way < 0 ? 'left' : way > 0 ? 'right' : undefined, word, isUrgent: true };
    }
    if (peril === 'flare' || peril === 'eruption') {
      const [way, word] = peril === 'flare' ? [run.wayToShade(x), 'Shade'] : [run.wayToCover(x), 'Roof'];
      return { side: way < 0 ? 'left' : 'right', word, isUrgent: true };
    }
    const { step } = mission;
    if (this.isTalking || mission.isListening) return NOWHERE;
    if (!step) {
      const { planet, terrain } = this.kit;
      const { shipX } = planet.layout;
      return pointTo(moment, { x: shipX, y: terrain.groundY(shipX), word: 'Ship', height: SIGNS.ship });
    }
    const goal = run.goalFrom(x, y);
    if (!goal) return NOWHERE;
    // Something hidden is found with the ears. The arrow only leads to where you can hear it.
    const isSecret = (mission.loudnessAt(x, y) ?? 0) > 0;
    if (isSecret) return NOWHERE;
    const height = step.do === 'calm' ? SIGNS.guardian : step.do === 'collect' ? heightOver(step) : SIGNS.machine;
    return pointTo(moment, { ...goal, word: wordFor(step), height, isUrgent: step.do === 'reach', isSecret: mission.way?.is === 'hidden' });
  }

  /** Where a sound comes from, and how far away that is. */
  private heardFrom(x: number, explorerX: number): { side: number; nearness: number } {
    return { side: (x - explorerX) / EARSHOT, nearness: this.closeness(x, explorerX) };
  }

  /** 1 is right here, and 0 is too far away to hear. */
  private closeness(x: number, explorerX: number): number {
    return Math.max(0, 1 - Math.abs(x - explorerX) / EARSHOT);
  }
}

function praiseFor(hits: number): string {
  if (hits === 0) return 'Not a single scratch!';
  return hits <= 4 ? 'Nicely done.' : 'That was hard. And you did it.';
}

/** A bell hangs above its place, and everything else floats a bit above it. */
function heightOver({ way }: MissionStep & { do: 'collect' }): number {
  if (way?.is === 'hanging') return way.height + SIGNS.item + 30;
  return way?.is === 'turned' ? SIGNS.item + 25 : SIGNS.item;
}

/** What the arrow to the goal of a step says. */
function wordFor(step: MissionStep): string {
  if (step.do === 'reach') return step.place;
  return step.do === 'calm' ? 'Guardian' : GOAL_WORDS[step.look];
}
