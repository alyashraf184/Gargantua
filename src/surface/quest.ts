import type { ArtKit, Moment, WorldArt } from '../art/kit';
import type { AdventureSound } from '../audio/gameAudio';
import { BODY } from '../config/adventureTuning';
import { VIEW } from '../config/tuning';
import type { Adventure, ChasePlan, CreatureKind, ItemLook, MachineLook, MissionStep } from '../data/adventure';
import { AdventureRun } from '../logic/adventure/adventureRun';
import type { Creature, CreatureNews } from '../logic/adventure/creature';
import type { AdventureEvent, GuardianNews, Harm } from '../logic/adventure/events';
import { gearOf } from '../logic/adventure/gear';
import type { MissionNews } from '../logic/adventure/missionRun';
import { isInDanger, perilAt } from '../logic/adventure/peril';
import { medalsOf, namesFor } from '../logic/adventure/medals';
import { itemId, missionProgress, shardId, shardsFound, stepId } from '../logic/adventure/saved';
import { ShardRow } from '../logic/adventure/shardRow';
import { isPlanetComplete } from '../logic/progress';
import type { MessageQueue } from '../logic/messageQueue';
import type { Peril } from '../logic/prompts';
import { stoneId } from '../logic/stones';
import type { Walker } from '../logic/walker';
import type { Services } from '../services';
import type { Obstacle } from '../ui/obstacles';
import { showMissionDone } from '../ui/missionDone';
import { RadioBox, readingSeconds } from '../ui/radioBox';
import type { Direction, SurfaceHud } from '../ui/surfaceHud';
import type { WorldLabel } from '../ui/worldLabels';
import { nameTags } from './nameTags';
import { QuestArt } from './questArt';

/** The first message comes after the name of the planet has gone away. */
const FIRST_RADIO_SECONDS = 3.4;
const RADIO_SECONDS = 0.9;
const RADIO_AFTER_MISSION = 3;
/** Said once, when the first stone of the whole journey wakes up. */
const ABOUT_STONES = 'If you need help, I will bring you back to this stone.';
/** The dangerous music goes on for a moment after the danger is gone. */
const ALARM_SECONDS = 2.5;
/** Nobody hears what happens farther away than this. */
const EARSHOT = 760;
/** The noise of a wall that comes after you gets louder in this many steps. */
const CHASE_STEPS = 12;
/** This much of the screen's edge counts as "not really visible". */
const EDGE = 50;
/** Most goals are about this tall. */
const GOAL_HEIGHT = 60;
/** How much the ground trembles when the volcano wakes up, and again when it erupts. */
const ERUPTION_SHAKES = 0.4;
/** The roar of a volcano, compared with that of a wall right behind you. */
const ERUPTION_ROARS = 0.3;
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
  crawler: 'crawler-warning',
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
  /** The mission was finished in this very moment. */
  isWon: boolean;
  /** Something heavy hit the ground nearby, from 0 to 1. */
  shaking: number;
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
  /** How often something hurt on this visit. */
  private hits = 0;
  private knowsStones: boolean;
  private hasWokenStone = false;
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
  ) {
    this.app = app;
    const { planet, terrain } = kit;
    const { save } = app;
    const taken = shardsFound(planet, adventure, save.shards);
    const { stones } = planet.layout;
    const progress = isAgain ? { stepsDone: 0, items: [] } : missionProgress(planet, adventure, save.steps);
    this.knowsStones = save.stones.size > 0;
    this.isInOneGo = progress.stepsDone === 0 && progress.items.length === 0;
    this.run = new AdventureRun(adventure, planet.layout, terrain, {
      taken,
      gear: gearOf(save.upgrades),
      awake: stones.map((_, index) => index).filter((index) => save.stones.has(stoneId(planet, index))),
      ...progress,
    });

    const { run } = this;
    this.art = new QuestArt(kit, adventure, run, world, () => this.facing);
    this.radioBox = new RadioBox(app);
    hud.showAdventure(run.vitals.mostHearts);
    hud.setShards(run.taken.size, adventure.shards.length);
    const radio = run.mission.step?.radio;
    if (radio) this.radio = { text: radio, in: FIRST_RADIO_SECONDS };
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
    const news: QuestNews = { isHurt: false, isWon: false, shaking: 0, isEnergyEmpty: false, down: undefined };
    this.shardRow.step(seconds);
    if (!this.run.mission.isDone) this.playedFor += seconds;
    this.facing = walker.facing;
    const isAlarming = isInDanger(this.run, walker.x, walker.y);
    this.alarm = isAlarming ? ALARM_SECONDS : Math.max(0, this.alarm - seconds);
    for (const event of this.run.takeEvents()) this.handle(event, walker, news);
    news.down = this.fallenTo;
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
    this.art.update(moment);
    this.hearJetpack(this.run.isJetting && !isPaused);
    this.hearChase(moment.explorer.x, isPaused);
    const { vitals, mission } = this.run;
    const { step, isDone, left } = mission;
    this.hud.setAdventure({
      hearts: vitals.hearts,
      energy: vitals.energy / vitals.mostEnergy,
      mission: {
        text: step?.text ?? '',
        found: this.found,
        left,
        isDone,
      },
      way: this.wayFor(moment),
    });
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
        audio.play('pulse');
        if (event.stunned > 0) audio.play('stun');
        this.art.pulse.send(walker.x, walker.y - BODY.height / 2);
        break;
      case 'too-tired':
        audio.play('too-tired');
        this.hud.refuse();
        break;
      case 'energy-empty':
        news.isEnergyEmpty = true;
        break;
      case 'shard':
        save.addShard(shardId(planet.id, event.index));
        this.takeShard(event.index);
        break;
      case 'checkpoint':
        // The stone sings. Only the very first one needs an explanation.
        this.hasWokenStone = true;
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
      case 'mission':
        this.goOn(event.news);
        news.isWon = this.run.mission.isDone;
        if (event.news.kind === 'item') this.sparkle(walker, 9);
        break;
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
    this.hud.setShards(run.taken.size, adventure.shards.length);
  }

  private hearCreature(what: CreatureNews, creature: Creature, x: number): void {
    const { audio } = this.app;
    const { puffs } = this.world;
    if (this.closeness(creature.x, x) === 0) return;
    const ground = this.kit.terrain.groundY(creature.x);
    const warning = WARNINGS[creature.kind];
    const spot = this.heardFrom(creature.x, x);
    if (what === 'warns' && warning) audio.play(warning, spot);
    if (what === 'strikes') audio.play('swoosh', spot);
    if (what === 'lands') audio.play('impact', { strength: 0.15, ...spot });
    if (creature.kind === 'crawler' && what !== 'warns') puffs.burst(creature.x, ground, 0.8);
    if (creature.kind === 'moth' && what === 'lands') puffs.burst(creature.x, ground, 0.4);
  }

  private goOn(news: MissionNews): void {
    const { audio, save } = this.app;
    const { planet } = this.kit;
    const { mission } = this.run;
    if (news.kind === 'late') return;
    if (news.kind === 'item') {
      audio.play('item');
      if (!this.isAgain) save.finishStep(itemId(planet.id, mission.done, news.index));
      return;
    }
    if (!this.isAgain) save.finishStep(stepId(planet.id, mission.done - 1));
    const { next } = news;
    if (!next) {
      this.celebrate();
      return;
    }
    audio.play('mission-step');
    const last = mission.mission.steps[mission.done - 1];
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
    const { title, thanks, reward, swift } = this.run.mission.mission;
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
      },
    );
    this.radio = { text: thanks, in: RADIO_AFTER_MISSION };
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
    // Whatever belongs to the mission is more important, so the stones wait for a quiet moment.
    if (!this.radio && this.hasWokenStone && !this.knowsStones && this.messages.isEmpty) {
      this.radio = { text: ABOUT_STONES, in: RADIO_SECONDS };
      this.knowsStones = true;
    }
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
  private wayFor({ scrollX, scrollY, explorer: { x, y } }: Moment): Direction {
    const { run } = this;
    const { mission } = run;
    const peril = this.perilAt(x, y);
    if (this.isUncomfortable && !this.kit.terrain.sky) {
      const way = run.wayToComfort(x);
      const word = this.kit.planet.hazard.kind === 'cold' ? 'Warmth' : 'Shade';
      return { side: way < 0 ? 'left' : way > 0 ? 'right' : undefined, word, isUrgent: true };
    }
    if (peril === 'flare' || peril === 'eruption') {
      const [way, word] = peril === 'flare' ? [run.wayToShade(x), 'Shade'] : [run.wayToCover(x), 'Roof'];
      return { side: way < 0 ? 'left' : 'right', word, isUrgent: true };
    }
    const { step } = mission;
    const goal = step ? run.goalFrom(x, y) : this.wayHome;
    const isUrgent = step?.do === 'reach';
    const word = step ? wordFor(step) : 'Ship';
    if (!goal) return { side: undefined, word: '', isUrgent: false };
    const spot = { x: goal.x - scrollX, y: goal.y - scrollY };
    if (spot.x < EDGE) return { side: 'left', word, isUrgent };
    if (spot.x > VIEW.width - EDGE) return { side: 'right', word, isUrgent };
    if (spot.y < 0) return { side: 'up', word, isUrgent, x: spot.x };
    if (spot.y - GOAL_HEIGHT > VIEW.height) return { side: 'down', word, isUrgent, x: spot.x };
    return { side: undefined, word: '', isUrgent: false };
  }

  /** The ship, once there is nothing left to do here. */
  private get wayHome(): { x: number; y: number } | undefined {
    const { planet, terrain } = this.kit;
    if (!isPlanetComplete(planet, this.app.save.scans)) return undefined;
    const { shipX } = planet.layout;
    return { x: shipX, y: terrain.groundY(shipX) };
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

/** What the arrow to the goal of a step says. */
function wordFor(step: MissionStep): string {
  if (step.do === 'reach') return step.place;
  return step.do === 'calm' ? 'Guardian' : GOAL_WORDS[step.look];
}
