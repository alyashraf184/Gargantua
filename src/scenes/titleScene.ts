import { TITLE } from '../data/story';
import { PLANETS } from '../data/planets';
import { between, ramp } from '../logic/ease';
import { lightsOn } from '../logic/goal';
import { MET_LIMA_ID, OPENING_ID } from '../logic/save';
import { dawnAt, LOOKOUT, TOWN_LAMPS, WORLDS, type Look, type Place } from '../logic/voyage';
import { SpeedDust } from '../space/opening/speedDust';
import { TitleDrop } from '../space/opening/titleDrop';
import { VoyageView } from '../space/opening/voyageView';
import { openTitleMenu } from '../ui/titleMenu';
import type { MenuHandle } from '../ui/uiLayer';
import { BaseScene, SCENES, type SceneKey } from './baseScene';

/** You can look around a little. In radians, and how quickly your head follows. */
const LOOKS = { right: 0.03, down: 0.014, speed: 1.9 };
/** Nobody hangs completely still in space. In radians, and in seconds for one turn. */
const FLOATS = { right: 0.0042, down: 0.0026, seconds: [23, 17] } as const;
/** When the picture, the lamps and the name come out of the dark. In seconds. */
const COMES = { picture: [0, 2.2], name: [0.7, 2.6], lamps: [1.1, 0.16] } as const;
/** Up and away: how far, compared with the distance to the planet, and how long it takes. */
const LEAVES = { far: 9, seconds: 1.5 };
/** Before the opening begins, it gets dark. In seconds. */
const DARK_SECONDS = 1.1;

/**
 * The first thing that anybody sees: the last minute of a night, and a name that glows like hot
 * wire. Every light of Lima that is on again burns down there on the ground, and with every
 * light the morning comes a bit closer. When all nine are on, the sun stands behind the name.
 */
export class TitleScene extends BaseScene {
  private voyage!: VoyageView;
  private name!: TitleDrop;
  private dust!: SpeedDust;
  private menu!: MenuHandle;
  private age = 0;
  private isStill = false;
  private lit: ReadonlySet<number> = new Set();
  private dawn = 0;
  /** Seconds since the ship has left, or since it began to get dark. */
  private leavingFor: number | undefined;
  private fadingFor: number | undefined;
  private readonly wanted: Look = { right: 0, down: 0 };
  private readonly look: Look = { right: 0, down: 0 };

  constructor() {
    super(SCENES.title);
  }

  create(): void {
    const { audio, save, settings } = this.app;
    this.age = 0;
    this.leavingFor = undefined;
    this.fadingFor = undefined;
    for (const look of [this.wanted, this.look]) Object.assign(look, { right: 0, down: 0 });
    this.isStill = settings.values.reducedMotion;
    audio.setAmbience('title');
    this.voyage = new VoyageView(this);
    this.dust = new SpeedDust(this);
    this.name = new TitleDrop(this, TITLE);
    this.countLights();
    this.menu = openTitleMenu(this.app, {
      onNewGame: () => {
        save.startNewGame();
        this.leaveInTheDark(SCENES.opening);
      },
      // An older game may have begun before there was a story.
      onContinue: () => (save.steps.has(OPENING_ID) ? this.takeOff() : this.leaveInTheDark(SCENES.opening)),
      onLook: (x, y) => Object.assign(this.wanted, { right: x * LOOKS.right, down: y * LOOKS.down }),
      onSaveErased: () => this.countLights(),
      onCalmMode: () => this.countLights(),
    });
    this.onEnd(() => {
      this.menu.close();
      this.name.dispose();
    });
    this.show(0);
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    const seconds = this.secondsOf(delta);
    this.isStill = this.app.settings.values.reducedMotion;
    this.age += seconds;
    if (this.leavingFor !== undefined) {
      this.leavingFor += seconds;
      if (this.leavingFor >= LEAVES.seconds) this.goTo(SCENES.starMap);
    }
    if (this.fadingFor !== undefined) this.fadingFor += seconds;
    this.show(seconds);
  }

  /** The sky says how far the trip has come, so no number has to. */
  private countLights(): void {
    const { save, settings } = this.app;
    this.lit = lightsOn(PLANETS, save, settings.values.calmMode);
    this.dawn = save.steps.has(MET_LIMA_ID) ? 1 : this.lit.size / TOWN_LAMPS.length;
  }

  private show(seconds: number): void {
    const { age, isStill, look, wanted, dawn } = this;
    const share = isStill ? 0 : 1 - Math.exp(-LOOKS.speed * seconds);
    look.right += (wanted.right - look.right) * share;
    look.down += (wanted.down - look.down) * share;
    const float = (turn: number, size: number): number => (isStill ? 0 : Math.sin((age / turn) * Math.PI * 2) * size);
    const camera = this.camera;
    const seen = {
      right: look.right + float(FLOATS.seconds[0], FLOATS.right),
      down: look.down + float(FLOATS.seconds[1], FLOATS.down),
    };
    const goes = ramp(this.leavingFor ?? 0, 0, 0.5);
    const dark = ramp(this.fadingFor ?? 0, 0, DARK_SECONDS * 0.85);
    this.voyage.show({
      age: age + 100,
      camera,
      look: seen,
      sun: { ...dawnAt(dawn), light: 1 },
      home: 1.35,
      day: 0,
      stars: between(1, 0.42, dawn),
      exposure: 1.3,
      flash: 0,
      black: Math.max(1 - ramp(age, ...COMES.picture), dark),
      lamps: TOWN_LAMPS.map((place, index) => ({ place, glow: this.lit.has(index) ? this.glowOf(index) : 0 })),
    });
    const { sunAt: sun, sunSeen } = this.voyage;
    const center = { ...sun, y: sun.y - sun.radius * (1 - sunSeen) };
    const light = between(0.34, 1, Math.min(1, sunSeen * 1.3));
    this.name.rest(age, center, light, dawn, ramp(age, ...COMES.name) * (1 - goes) * (1 - dark));
    if (!isStill) this.dust.update(seconds, camera, seen);
  }

  /** One after the other they go on, and then they breathe like real lamps far away. */
  private glowOf(index: number): number {
    const [from, every] = COMES.lamps;
    const on = ramp(this.age, from + index * every, from + index * every + 0.5);
    return on * (this.isStill ? 0.62 : 0.6 + 0.08 * Math.sin(this.age * 1.3 + index * 2.2));
  }

  /** On the way out, the planet falls away below you. */
  private get camera(): Place {
    const gone = (this.leavingFor ?? 0) / LEAVES.seconds;
    if (gone === 0) return LOOKOUT;
    const [home] = WORLDS;
    const far = (1 + LEAVES.far) ** (gone * gone * gone);
    return {
      x: home.x + (LOOKOUT.x - home.x) * far,
      y: home.y + (LOOKOUT.y - home.y) * far,
      z: home.z + (LOOKOUT.z - home.z) * far,
    };
  }

  /** Away from the planet, and off to the map. Any key makes it quicker. */
  private takeOff(): void {
    if (this.leavingFor !== undefined) return;
    if (this.isStill) return this.goTo(SCENES.starMap);
    const { audio, ui } = this.app;
    this.leavingFor = 0;
    ui.setAsleep(true);
    this.menu.element.classList.add('title--leaves');
    audio.play('swoosh', { strength: 0.8 });
    const skip = (): void => this.goTo(SCENES.starMap);
    for (const sign of ['keydown', 'pointerdown'] as const) {
      window.addEventListener(sign, skip, { once: true });
      this.onEnd(() => window.removeEventListener(sign, skip));
    }
  }

  /** The name goes out, and the night with it. The opening begins in the dark, too. */
  private leaveInTheDark(next: SceneKey): void {
    if (this.fadingFor !== undefined) return;
    this.fadingFor = 0;
    this.app.ui.setAsleep(true);
    this.menu.element.classList.add('title--leaves');
    this.time.delayedCall(DARK_SECONDS * 1000, () => this.goTo(next));
  }
}
