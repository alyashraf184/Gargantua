import { TITLE } from '../data/story';
import { between, ramp } from '../logic/ease';
import type { Sound } from '../audio/gameAudio';
import { BLINKS_AT, DARK_AT, goesOutAt, LIGHTS_AT, lineAt, OPENING_SECONDS, RUSH_FROM, RUSH_TO, TITLE_AT } from '../logic/opening';
import { OPENING_ID } from '../logic/save';
import { cameraAt, stillDark, sunAt, type Look } from '../logic/voyage';
import { PassingShip } from '../space/opening/passingShip';
import { SpeedDust } from '../space/opening/speedDust';
import { Thread } from '../space/opening/thread';
import { TitleDrop } from '../space/opening/titleDrop';
import { VoyageView } from '../space/opening/voyageView';
import '../styles/opening.css';
import { onAnyKey } from '../ui/anyKey';
import { el, placeIn } from '../ui/dom';
import { VIEW } from '../config/tuning';
import { BaseScene, SCENES } from './baseScene';

/** You can look around a little with the mouse. In radians, and how quickly your head follows. */
const LOOKS = { right: 0.034, down: 0.02, speed: 2.4 };
/** Nobody floats completely still. In radians, and in seconds for one turn. */
const FLOATS = { right: 0.0028, down: 0.0021, seconds: [11, 7.3] } as const;
/** When the big sounds start, in seconds. The rush ends exactly when the camera stands still. */
const HEARD = { hum: 0.05, ship: 0.3, rush: 2.3, music: 1.8 };
/** Whoever skips the opening does not want to hear the rest of it on the map. */
const SOUNDS: readonly Sound[] = ['deep-hum', 'ship-passes', 'her-light', 'light-out', 'rush'];
/** How many stars you can see. Next to a bright star, a camera sees hardly any. */
const STARS = { inTheLight: 0.3, far: 1, inTheDark: 0.62, atSunrise: 0.34 };
/** So quickly does the camera get used to the sunrise. In seconds. */
const FLASH = 0.5;
/** How long the picture needs to come out of the black at the beginning. */
const OPENS = 2.6;

/** What happened before the game begins: one long look, without a cut. Any key goes on. */
export class OpeningScene extends BaseScene {
  private age = 0;
  private isOver = false;
  private voyage!: VoyageView;
  private thread!: Thread;
  private dust!: SpeedDust;
  private ship!: PassingShip;
  private title!: TitleDrop;
  private words!: HTMLElement;
  private root!: HTMLElement;
  private said: string | undefined;
  private isStill = false;
  private readonly wanted: Look = { right: 0, down: 0 };
  private readonly look: Look = { right: 0, down: 0 };

  constructor() {
    super(SCENES.opening);
  }

  create(): void {
    const { audio, settings, ui, save } = this.app;
    this.age = 0;
    this.isOver = false;
    this.said = undefined;
    this.isStill = settings.values.reducedMotion;
    for (const look of [this.wanted, this.look]) Object.assign(look, { right: 0, down: 0 });
    // No music yet. It begins with the name of the game.
    audio.setAmbience('silence', 2);

    this.voyage = new VoyageView(this);
    this.dust = new SpeedDust(this);
    this.thread = new Thread(this);
    this.ship = new PassingShip(this);
    this.title = new TitleDrop(this, TITLE);
    this.words = el('p', { className: 'opening__words', attributes: { role: 'status' } });
    const goOn = (): void => {
      this.isOver = true;
    };
    this.root = el(
      'section',
      { className: 'opening', attributes: { 'aria-label': 'How it began' }, onClick: goOn },
      this.words,
      el('p', { className: 'opening__hint', text: 'Press any key or click to skip' }),
    );
    this.root.addEventListener('pointermove', (event) => {
      const { x, y } = placeIn(this.root, event);
      this.wanted.right = ((x / VIEW.width) * 2 - 1) * LOOKS.right;
      this.wanted.down = ((y / VIEW.height) * 2 - 1) * LOOKS.down;
    });
    const menu = ui.openMenu(this.root, { onEscape: goOn, onKey: onAnyKey(goOn), settleMs: 500 });
    // Whoever has seen how it began does not have to see it again.
    save.finishStep(OPENING_ID);
    this.onEnd(() => {
      menu.close();
      for (const sound of SOUNDS) audio.hush(sound);
      this.ship.dispose();
      this.title.dispose();
    });
    this.showPicture(0);
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    const seconds = this.secondsOf(delta);
    const before = this.age;
    this.age += seconds;
    const { age, app } = this;
    const { audio } = app;
    const isNow = (moment: number): boolean => before < moment && age >= moment;
    this.turnHead(seconds);
    this.showPicture(seconds);
    this.say(lineAt(age));
    if (isNow(HEARD.hum)) audio.play('deep-hum');
    if (isNow(HEARD.ship)) audio.play('ship-passes');
    LIGHTS_AT.forEach((moment, index) => {
      if (isNow(moment)) audio.play('her-light', { notes: [index] });
      if (isNow(goesOutAt(index))) audio.play('light-out', { strength: 1 - index / (LIGHTS_AT.length - 1) });
    });
    for (const moment of BLINKS_AT) if (isNow(moment)) audio.play('her-light', { notes: [0] });
    if (isNow(RUSH_TO - HEARD.rush)) audio.play('rush');
    if (isNow(TITLE_AT)) this.sayTitle();
    if (isNow(TITLE_AT + HEARD.music)) audio.setAmbience('space', 3);
    if (this.isOver || age >= OPENING_SECONDS) this.goTo(SCENES.starMap);
  }

  private say(line: string | undefined): void {
    if (line === this.said) return;
    this.said = line;
    this.words.classList.toggle('opening__words--on', line !== undefined);
    if (line !== undefined) this.words.textContent = line;
  }

  private turnHead(seconds: number): void {
    if (this.isStill) return;
    const share = 1 - Math.exp(-LOOKS.speed * seconds);
    this.look.right += (this.wanted.right - this.look.right) * share;
    this.look.down += (this.wanted.down - this.look.down) * share;
  }

  private showPicture(seconds: number): void {
    const { age, isStill } = this;
    const camera = cameraAt(age, isStill);
    const float = (turn: number, size: number): number => (isStill ? 0 : Math.sin((age / turn) * Math.PI * 2) * size);
    const look = {
      right: this.look.right + float(FLOATS.seconds[0], FLOATS.right),
      down: this.look.down + float(FLOATS.seconds[1], FLOATS.down),
    };
    const isMorning = age >= RUSH_FROM;
    // Her lights go out, and the light of the sun with them. What is left is the night.
    const night = ramp(age, DARK_AT - 2.6, DARK_AT + 0.4);
    const sunrise = ramp(age, TITLE_AT - 0.3, TITLE_AT + 0.5);
    const away = ramp(age, LIGHTS_AT[0] - 2, LIGHTS_AT[2]);
    // From far away, one star among many is not worth a look. Only her lights are.
    const faded = between(1, 0.05, ramp(age, LIGHTS_AT[1], LIGHTS_AT[3]));
    const stars = between(between(between(STARS.inTheLight, STARS.far, away), STARS.inTheDark, night), STARS.atSunrise, sunrise);
    this.voyage.show({
      age,
      camera,
      look,
      sun: { ...sunAt(age), light: isMorning ? sunrise : (1 - night) * faded },
      home: isMorning ? sunrise * 1.5 : between(between(1.5, 0.9, away), 0.05, night),
      day: between(1, 0.05, night),
      stars,
      exposure: 1.3,
      flash: isStill || age < TITLE_AT ? 0 : Math.exp(-(age - TITLE_AT) / FLASH),
      black: Math.max(1 - ramp(age, 0, OPENS), isStill ? stillDark(age) : 0),
    });
    if (!isStill) this.dust.update(seconds, camera, look);
    this.thread.update(age, camera, look);
    const { sunAt: sun, shot, sunSeen } = this.voyage;
    this.ship.update(age, sun, shot.sun.light, isStill);
    const center = { ...sun, y: sun.y - sun.radius * (1 - sunSeen) };
    this.title.update(age - TITLE_AT, center, shot.sun.light * between(0.7, 1, sunSeen), isStill);
  }

  /** The one moment in which the game says its name. */
  private sayTitle(): void {
    // The letters are painted, so a screen reader gets them as a word.
    this.root.classList.add('opening--title');
    this.app.audio.play('title-drop');
    this.root.append(el('p', { className: 'opening__title', attributes: { role: 'status' }, text: TITLE }));
  }
}
