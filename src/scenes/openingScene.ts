import type { Point } from '../art/field';
import { createShip, type Ship } from '../art/ship';
import { QUEST } from '../data/story';
import { clamp01, ramp } from '../logic/ease';
import { BLINKS_AT, journeyAt, lightsAt, lineAt, OPENING_SECONDS, SONG_BEGINS, TITLE_AT } from '../logic/opening';
import { OPENING_ID } from '../logic/save';
import { addDeepField, DeepFieldView } from '../space/deepField';
import '../styles/opening.css';
import { onAnyKey } from '../ui/anyKey';
import { el } from '../ui/dom';
import { lettering } from '../ui/lettering';
import { lightPlace, MiraLights } from '../ui/miraLights';
import { BaseScene, SCENES } from './baseScene';

/** Where the nine lights stand in the picture. */
const LIGHTS = { left: 380, top: 66, width: 520 };
const SKY = { x: -2300, y: 1500, drift: 5 };
/** With less motion, her ship stays here, in the middle of her lights. */
const WAITS: Point = { x: 594, y: 400 };
/** Mira is far away, so her ship is small. */
const SHIP = { scale: 0.42, arrivesFrom: { x: -430, y: 250 }, leavesTo: { x: 330, y: -210 } };

/** What happened before the game begins. Any key goes on. */
export class OpeningScene extends BaseScene {
  private age = 0;
  private isOver = false;
  private readonly sky = new DeepFieldView();
  private ship!: Ship;
  private nine!: MiraLights;
  private words!: HTMLElement;
  private root!: HTMLElement;
  private said: string | undefined;
  private isStill = false;

  constructor() {
    super(SCENES.opening);
  }

  create(): void {
    const { audio, settings, ui, save } = this.app;
    this.age = 0;
    this.isOver = false;
    this.said = undefined;
    this.isStill = settings.values.reducedMotion;
    audio.setAmbience('space');
    Object.assign(this.sky.scroll, { x: SKY.x, y: SKY.y });
    this.sky.twinkle = this.isStill ? 0 : 1;
    addDeepField(this, this.sky);
    this.ship = createShip(this, { style: 'painted', calm: () => this.isStill }).setScale(SHIP.scale).setLegs(0).setPilot(true);

    this.nine = new MiraLights(new Set(), 'opening__lights');
    Object.assign(this.nine.element.style, { left: `${LIGHTS.left}px`, top: `${LIGHTS.top}px`, width: `${LIGHTS.width}px` });
    this.words = el('p', { className: 'opening__words', attributes: { role: 'status' } });
    const goOn = (): void => {
      this.isOver = true;
    };
    this.root = el(
      'section',
      { className: 'opening', attributes: { 'aria-label': 'How it began' }, onClick: goOn },
      this.nine.element,
      this.words,
      el('p', { className: 'opening__hint', text: 'Press any key or click to skip' }),
    );
    const menu = ui.openMenu(this.root, { onEscape: goOn, onKey: onAnyKey(goOn), settleMs: 500 });
    // Whoever has seen how it began does not have to see it again.
    save.finishStep(OPENING_ID);
    this.onEnd(() => {
      menu.close();
      audio.hush('miras-song');
    });
    this.moveShip();
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    const seconds = this.secondsOf(delta);
    const before = this.age;
    this.age += seconds;
    const { age, app } = this;
    const { audio } = app;
    const isNow = (moment: number): boolean => before < moment && age >= moment;
    if (!this.isStill) this.sky.scroll.x += SKY.drift * seconds;
    this.nine.set(lightsAt(age));
    this.moveShip();
    this.say(lineAt(age));
    if (isNow(SONG_BEGINS)) audio.play('miras-song');
    for (const moment of BLINKS_AT) {
      if (!isNow(moment)) continue;
      audio.play('miras-song', { notes: [0] });
      this.nine.sing();
    }
    if (isNow(TITLE_AT)) this.showQuest();
    if (this.isOver || age >= OPENING_SECONDS) this.goTo(SCENES.starMap);
  }

  private say(line: string | undefined): void {
    if (line === this.said) return;
    this.said = line;
    this.words.classList.toggle('opening__words--on', line !== undefined);
    if (line !== undefined) this.words.textContent = line;
  }

  /** What all of it is for, as big as the name of a planet. */
  private showQuest(): void {
    this.app.audio.play('miras-song', { notes: [0, 1, 2] });
    this.root.classList.add('opening--title');
    this.root.append(
      el('div', { className: 'opening__title', attributes: { role: 'status', 'aria-label': QUEST } }, lettering(QUEST, { banded: true, animated: true })),
    );
  }

  /** She flies from light to light, and then away into the dark. */
  private moveShip(): void {
    const at = journeyAt(this.age);
    const isFlying = !this.isStill;
    const place = isFlying ? this.placeOnWay(at) : WAITS;
    const next = this.placeOnWay(at + 0.12);
    const last = 8;
    const away = clamp01((at - last) / 5);
    this.ship
      .setVisible(at > -1 && away < 1)
      .setPosition(place.x, place.y + 26)
      .setScale(SHIP.scale * (isFlying ? 1 - 0.8 * away : 1))
      .setAlpha(ramp(at, -1, -0.85) * (1 - ramp(away, 0.6, 1)))
      .setRotation(isFlying ? Math.max(-0.5, Math.min(0.5, (next.x - place.x) * 0.012)) : 0)
      .setFlame(isFlying ? 0.75 : 0.4);
  }

  private placeOnWay(at: number): Point {
    const spots = Array.from({ length: 9 }, (_, index) => {
      const { x, y } = lightPlace(index, LIGHTS.width);
      return { x: LIGHTS.left + x, y: LIGHTS.top + y };
    });
    const [first, last] = [spots[0], spots[8]];
    const { arrivesFrom, leavesTo } = SHIP;
    if (at < 0) return { x: first.x - arrivesFrom.x * at, y: first.y - arrivesFrom.y * at };
    if (at >= 8) {
      const far = Math.min(1, (at - 8) / 5);
      return { x: last.x + leavesTo.x * far, y: last.y + leavesTo.y * far };
    }
    const index = Math.floor(at);
    // She slows down a little at every light.
    const share = ramp(at - index, 0, 1);
    const [from, to] = [spots[index], spots[index + 1]];
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  }
}
