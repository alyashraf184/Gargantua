import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { ramp } from '../../logic/ease';
import { letteringPaths } from '../../ui/lettering';
import { TITLE_GLSL } from './titleGlsl';

const KEY = 'opening-title';
/** Where the name stands in the picture, and how wide it is. */
const NAME = { x: VIEW.width / 2, y: 292, width: 1000 };
/** Around the letters, there has to be room for their own light. In the units of our alphabet, which is 100 high. */
const ROOM = 26;
/** Between two letters there is a bit more air than on the title screen. */
const EXTRA_GAP = 20;
/** The picture stores how far every dot is from the middle of a line, up to this distance. */
export const REACH = 20;
const DOTS_PER_UNIT = 2;

/** It lands a bit too big, and then it slowly moves away. */
const MOVES = { from: 1.16, lands: 0.5, drifts: 0.0062 };

/**
 * The name of the game, as dark metal in front of a rising star. The light has to go around the
 * letters, so they throw long shadows toward you. Then it reaches their faces.
 */
export class TitleDrop {
  private age = 0;
  /** How far the light has climbed up the letters, if it does not do that by itself. */
  private face: number | undefined;
  private shown = 1;
  private sun = { x: 0, y: 0, radius: 1, light: 0 };
  private isStill = false;
  private readonly shader: Phaser.GameObjects.Shader;

  constructor(private readonly scene: Phaser.Scene, text: string) {
    const { letters, width, height } = letteringPaths(text, EXTRA_GAP);
    const size = { width: width + ROOM * 2, height: height + ROOM * 2 };
    if (!scene.textures.exists(KEY)) paintDistances(scene, letters, size);
    const scale = NAME.width / width;
    this.shader = scene.add
      .shader(
        {
          name: 'TitleDrop',
          fragmentSource: TITLE_GLSL,
          initialUniforms: {
            uLetters: 0,
            uSize: [VIEW.width, VIEW.height],
            uMiddle: [NAME.x, NAME.y],
            uHalf: [(size.width * scale) / 2, (size.height * scale) / 2],
            uUnit: scale,
          },
          setupUniforms: (set: (name: string, value: unknown) => void) => {
            const { age, sun, isStill } = this;
            const isResting = this.face !== undefined;
            const landed = isStill || isResting ? 1 : 1 + (MOVES.from - 1) * Math.exp(-age / (MOVES.lands / 3)) - MOVES.drifts * age;
            set('uZoom', landed);
            set('uSun', [sun.x, sun.y, sun.radius]);
            set('uGlare', sun.light);
            set('uShown', isResting ? this.shown : ramp(age, 0, isStill ? 0.9 : 0.12));
            set('uFace', this.face ?? ramp(age, 0.25, 2.1));
            set('uFlash', isStill || isResting ? 0 : Math.exp(-age / 0.22));
            set('uTime', age);
          },
        },
        VIEW.width / 2,
        VIEW.height / 2,
        VIEW.width,
        VIEW.height,
        [KEY],
      )
      .setVisible(false);
  }

  /** @param age seconds since the name has appeared. Below 0, it is not there yet. */
  update(age: number, sun: { x: number; y: number; radius: number }, light: number, isStill: boolean): void {
    this.shader.setVisible(age >= 0);
    this.age = Math.max(0, age);
    this.sun = { ...sun, light };
    this.isStill = isStill;
  }

  /**
   * The name simply stands there, as on the title screen.
   *
   * @param face from 0, only a glowing wire, to 1, in the full light of the morning
   * @param shown 0 is invisible
   */
  rest(age: number, sun: { x: number; y: number; radius: number }, light: number, face: number, shown: number): void {
    this.update(age, sun, light, false);
    this.face = face;
    this.shown = shown;
  }

  dispose(): void {
    this.scene.textures.remove(KEY);
  }
}

/**
 * Paints the letters again and again with a thinner and brighter pen. So the brightness of every dot
 * says how far it is from the middle of its line, and the graphics card can find edges, faces
 * and shadows with it.
 */
function paintDistances(
  scene: Phaser.Scene,
  letters: ReturnType<typeof letteringPaths>['letters'],
  size: { width: number; height: number },
): void {
  const texture = scene.textures.createCanvas(KEY, Math.round(size.width * DOTS_PER_UNIT), Math.round(size.height * DOTS_PER_UNIT));
  if (!texture) throw new Error('Could not paint the title.');
  const pen = texture.context;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, texture.width, texture.height);
  pen.scale(DOTS_PER_UNIT, DOTS_PER_UNIT);
  pen.translate(ROOM, ROOM);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  const paths = letters.map(({ path, x }) => ({ line: new Path2D(path), x }));
  for (let far = REACH; far > 0.2; far -= 0.25) {
    const bright = Math.round((1 - far / REACH) * 255);
    pen.strokeStyle = `rgb(${bright}, ${bright}, ${bright})`;
    pen.lineWidth = far * 2;
    for (const { line, x } of paths) {
      pen.save();
      pen.translate(x, 0);
      pen.stroke(line);
      pen.restore();
    }
  }
  texture.refresh();
}
