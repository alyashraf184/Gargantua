import { BrittleArt } from '../art/adventure/brittleArt';
import { CaughtLights } from '../art/adventure/caughtLights';
import { ChaseArt, type ChaseLook } from '../art/adventure/chaseArt';
import { EelArt } from '../art/adventure/eelArt';
import { FlareArt } from '../art/adventure/flareArt';
import { GeyserArt } from '../art/adventure/geyserArt';
import { GlassArt } from '../art/adventure/glassArt';
import { GuardianArt } from '../art/adventure/guardianArt';
import { JetArt } from '../art/adventure/jetArt';
import { LanternArt } from '../art/adventure/lanternArt';
import { LavaArt } from '../art/adventure/lavaArt';
import { LeaperArt } from '../art/adventure/leaperArt';
import { BRITTLE_LOOKS, CREATURE_LOOKS, ICE_GEYSER, LEAPER_LOOKS } from '../art/adventure/looks';
import { MeteorArt } from '../art/adventure/meteorArt';
import { MissionArt } from '../art/adventure/missionArt';
import { MothArt } from '../art/adventure/mothArt';
import { ParasolArt } from '../art/adventure/parasolArt';
import { PhantomArt } from '../art/adventure/phantomArt';
import { PulseArt } from '../art/adventure/pulseArt';
import { SailArt } from '../art/adventure/sailArt';
import { ShardArt } from '../art/adventure/shardArt';
import { SkaterArt } from '../art/adventure/skaterArt';
import { SkyfallArt } from '../art/adventure/skyfallArt';
import { StormArt } from '../art/adventure/stormArt';
import { StreamArt } from '../art/adventure/streamArt';
import { TumblerArt } from '../art/adventure/tumblerArt';
import { SeedRideArt } from '../art/adventure/seedRideArt';
import { WindArt } from '../art/adventure/windArt';
import { WishlingArt } from '../art/adventure/wishlingArt';
import { ShardBeams } from '../art/grandSky/shardBeams';
import { DEPTH, glowDepth, type ArtKit, type Living, type Moment, type ScreenSpot, type WorldArt } from '../art/kit';
import { Sparkles } from '../art/sparkles';
import { SHARDS, UPDRAFT } from '../config/adventureTuning';
import type { Adventure, ChasePlan } from '../data/adventure';
import type { AdventureRun } from '../logic/adventure/adventureRun';
import type { Creature } from '../logic/adventure/creature';
import { Eel } from '../logic/adventure/eel';
import { Lantern } from '../logic/adventure/lantern';
import { Leaper } from '../logic/adventure/leaper';
import { heightOf } from '../logic/adventure/missionRun';
import { Moth } from '../logic/adventure/moth';
import type { Stage } from '../logic/adventure/rhythm';
import { Parasol } from '../logic/adventure/parasol';
import { Skater } from '../logic/adventure/skater';
import { Tumbler } from '../logic/adventure/tumbler';
import { Wishling } from '../logic/adventure/wishling';

/** What the walls that come after you are made of. */
const CHASE_LOOKS: Readonly<Record<ChasePlan['with'], ChaseLook>> = {
  frost: { shape: 'crystals', colors: ['#bfeaf4', '#8fcbe8', '#639fd6', '#4676b8', '#345a9a'], edge: '#ffffff', glow: 0xc9f6ff, tag: 'imagined' },
  ash: { shape: 'clouds', colors: ['#8d7a80', '#766570', '#5e4f5d', '#47394a', '#332838'], edge: '#ffb877', glow: 0xff8a4a, tag: 'theory' },
  squall: { shape: 'crystals', colors: ['#effff8', '#b4f0dc', '#6bcfc0', '#3a9ea4', '#216a8c'], edge: '#ffffff', glow: 0xc9fff0, tag: 'theory' },
};

/** How much the volcano has to show, from 0 to 1. */
const VOLCANO_LEVELS: Readonly<Record<Stage, number>> = { quiet: 0, warning: 0.4, here: 1 };

/** The light of the arrows in a chimney. */
const HOT = 0xffe2b0;

/** Every picture that belongs to an adventure, painted at the start. */
export class QuestArt {
  readonly shards: ShardArt;
  readonly pulse: PulseArt;
  readonly skyfall: SkyfallArt;
  readonly brittle: BrittleArt;
  readonly guardian: GuardianArt | undefined;
  /** Little crystals for good news. */
  readonly sparkles: Sparkles;
  private readonly mission: MissionArt;
  private readonly parts: readonly Living[];

  /** @param facing where the explorer looks, for the flame of the jetpack */
  constructor(
    private readonly kit: ArtKit,
    adventure: Adventure,
    private readonly run: AdventureRun,
    private readonly world: WorldArt,
    facing: () => -1 | 1,
  ) {
    const { terrain } = kit.planet;
    const { puffs } = world;
    const look = CREATURE_LOOKS[terrain];
    const places = adventure.shards.map((spot) => ({ x: spot.x, y: heightOf(spot, kit.terrain) - SHARDS.height }));
    this.shards = new ShardArt(kit, places, (index) => run.taken.has(index), glowDepth(kit, DEPTH.targets + 1));
    this.mission = new MissionArt(kit, run.mission);
    this.pulse = new PulseArt(kit, run.gear.pulse.reach);
    this.skyfall = new SkyfallArt(kit, run.skyfall, look, puffs, world.volcano ? 'left' : 'right');
    this.brittle = new BrittleArt(kit, run.brittle, BRITTLE_LOOKS[terrain], puffs);
    this.guardian = run.guardian && new GuardianArt(kit, run.guardian, look, puffs);

    this.sparkles = new Sparkles(kit);

    const parts: Living[] = [
      this.sparkles,
      new WindArt(kit, adventure, () => run.winds.strength),
      new PhantomArt(kit, adventure),
      this.mission,
      this.shards,
      this.pulse,
      this.skyfall,
      this.brittle,
      new GeyserArt(kit, run.geysers, ICE_GEYSER),
      ...run.creatures.map((creature) => this.paintCreature(creature, run)),
      new SeedRideArt(kit, run.toys, look),
    ];
    if (this.guardian) parts.push(this.guardian);
    if (kit.planet.grandSky) {
      parts.push(new MeteorArt(kit, run.meteors), new CaughtLights(kit, run.meteors));
      parts.push(new ShardBeams(kit, places, (index) => run.taken.has(index)));
    }
    if (adventure.updrafts) {
      const { speed } = UPDRAFT;
      const rising = adventure.updrafts.map((it) => ({
        ...it,
        from: kit.terrain.groundY(it.x),
        to: it.top,
        speed,
        isOn: () => !it.isHot || run.winds.isHot,
        color: it.isHot && HOT,
      }));
      parts.push(new StreamArt(kit, rising));
    }
    // The world has painted the floes already. Now they start to move.
    world.floes?.follow(run.floes.floes);
    if (run.glass) parts.push(new GlassArt(kit, run.glass, puffs));
    if (adventure.storm) parts.push(new StormArt(kit, run.winds, adventure.storm));
    if (adventure.mission.steps.some((step) => step.do === 'reach' && step.flood)) {
      parts.push(new LavaArt(kit, run.lava, world.shades ?? []));
    }
    const star = (): ScreenSpot => world.star();
    for (const step of adventure.mission.steps) {
      if (step.do !== 'reach') continue;
      if (step.chase) parts.push(new ChaseArt(kit, run.chase, CHASE_LOOKS[step.chase.with]));
      if (step.sail) parts.push(new SailArt(kit, run.sail, step.sail, star));
    }
    if (run.gear.hasJetpack) {
      parts.push(new JetArt(kit, puffs, () => ({ isOn: run.isJetting, facing: facing() })));
    }
    if (run.flares && run.shadows) {
      parts.push(new FlareArt(kit, run.flares, run.shadows, star));
    }
    this.parts = parts;
  }

  update(moment: Moment): void {
    for (const part of this.parts) part.update(moment);
    this.world.water?.lightUp(this.mission.isShining ? 1 : 0);
    this.world.volcano?.wake(VOLCANO_LEVELS[this.run.volcano?.stage ?? 'quiet']);
  }

  private paintCreature(creature: Creature, run: AdventureRun): Living {
    const { kit } = this;
    const { puffs } = this.world;
    const look = CREATURE_LOOKS[kit.planet.terrain];
    const isDangerNear = (): boolean => run.flares !== undefined && run.flares.stage !== 'quiet';
    const invites = (): boolean => run.toys.invites(creature);
    if (creature instanceof Wishling) return new WishlingArt(kit, creature, look, invites);
    if (creature instanceof Moth) return new MothArt(kit, creature, look, invites);
    if (creature instanceof Skater) return new SkaterArt(kit, creature, look, puffs);
    if (creature instanceof Leaper) return new LeaperArt(kit, creature, LEAPER_LOOKS[kit.planet.terrain] ?? look);
    if (creature instanceof Tumbler) return new TumblerArt(kit, creature, look, puffs);
    if (creature instanceof Lantern) return new LanternArt(kit, creature, look);
    if (creature instanceof Eel) return new EelArt(kit, creature, look);
    if (creature instanceof Parasol) return new ParasolArt(kit, creature, look, isDangerNear);
    throw new Error(`Nobody has painted a ${creature.kind} yet.`);
  }
}
