import Phaser from 'phaser';
import { SYSTEMS } from '../../data/planets';
import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';

/** Size of the outer orbit on the screen, and seconds for one trip around it. */
const RADIUS = 66;
const TRIP_SECONDS = 6;
const ROOM = 40;
const OUTER = '#8fd8ff';
const INNER = '#ffcf7a';

/**
 * A little model of light: this planet and its inner neighbor going around the
 * star. Each time one of them passes the top, one of its beads lights up, so
 * you can count 2 beats against 3.
 */
export const drawOrbitRhythm: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures, planet } = kit;
  const system = SYSTEMS.find(({ id }) => id === planet.system);
  const orbit = planet.orbitAu.value;
  const inner = system?.planets.filter((other) => other.orbitAu < orbit).at(-1);
  if (!inner) throw new Error(`${planet.name} has no neighbor closer to its star.`);
  const size = inner.orbitAu / orbit;
  // Kepler's law: from the size of an orbit follows how long one trip takes.
  const bodies = [
    { radius: RADIUS, seconds: TRIP_SECONDS, beats: 2, color: OUTER, width: 26 },
    { radius: RADIUS * size, seconds: TRIP_SECONDS * size ** 1.5, beats: 3, color: INNER, width: 30 },
  ];

  const middle = { x: x + 74, y: y - 134 };
  addProjector(kit, middle.x, y);
  const width = (RADIUS + ROOM) * 2;
  const rings = pictures.paint(width, width, (context) => {
    context.translate(width / 2, width / 2);
    for (const { radius, color } of bodies) {
      for (const [thickness, opacity] of [[6, 0.14], [1.6, 0.85]] as const) {
        context.beginPath();
        context.arc(0, 0, radius, 0, Math.PI * 2);
        context.lineWidth = thickness;
        context.strokeStyle = css(rgb(color), opacity);
        context.stroke();
      }
    }
    // The start line, where the beats are counted.
    context.setLineDash([4, 4]);
    context.lineWidth = 1.5;
    context.strokeStyle = css(rgb('#ffffff'), 0.7);
    context.beginPath();
    context.moveTo(0, -bodies[1].radius + 12);
    context.lineTo(0, -RADIUS - 12);
    context.stroke();
    const star = context.createRadialGradient(0, 0, 0, 0, 0, 24);
    star.addColorStop(0, '#fff0d8');
    star.addColorStop(0.35, '#ff8a55');
    star.addColorStop(1, css(rgb('#ff5a3c'), 0));
    context.fillStyle = star;
    context.fillRect(-24, -24, 48, 48);
  });
  stage.addMeasured(scene.add.image(middle.x, middle.y, rings), DEPTH.targets + 1);

  const dot = (color: string): string =>
    pictures.paint(32, 32, (context) => {
      const light = context.createRadialGradient(16, 16, 0, 16, 16, 16);
      light.addColorStop(0, '#ffffff');
      light.addColorStop(0.34, css(rgb(color)));
      light.addColorStop(0.42, css(rgb(color), 0.5));
      light.addColorStop(1, css(rgb(color), 0));
      context.fillStyle = light;
      context.fillRect(0, 0, 32, 32);
    });
  const movers = bodies.map((body, row) => {
    const picture = dot(body.color);
    const add = (atX: number, atY: number, size: number): Phaser.GameObjects.Image =>
      stage.addMeasured(scene.add.image(atX, atY, picture).setDisplaySize(size, size), DEPTH.targets + 2);
    const beads = Array.from({ length: body.beats }, (_, i) =>
      add(middle.x + RADIUS + 36 + i * 21, middle.y - 11 + row * 22, 20),
    );
    return { ...body, planet: add(0, 0, body.width), beads };
  });

  return {
    ring: ringInWorld(middle.x, middle.y, RADIUS + 18),
    update({ time }): void {
      const now = kit.isStill() ? 0 : time;
      for (const { radius, seconds, beats, planet: ball, beads } of movers) {
        const trips = now / seconds;
        const angle = trips * Phaser.Math.TAU - Math.PI / 2;
        ball.setPosition(middle.x + Math.cos(angle) * radius, middle.y + Math.sin(angle) * radius);
        const latest = Math.floor(trips) % beats;
        const age = (trips % 1) * seconds;
        beads.forEach((bead, i) => {
          const flash = i === latest ? Math.exp(-age * 2.2) : 0;
          // Without motion, all beads simply stay lit: 2 against 3.
          bead.setAlpha(kit.isStill() ? 0.9 : i <= latest ? 0.55 + flash * 0.45 : 0.2);
          bead.setDisplaySize(20 + flash * 14, 20 + flash * 14);
        });
      }
    },
  };
};

/** The box that the model of light comes out of. We made that up, of course. */
function addProjector(kit: Parameters<DrawTarget>[0]['kit'], x: number, y: number): void {
  const width = 200;
  const height = 74;
  const box = new Path2D();
  box.roundRect(78, 44, 44, 24, 6);
  const lens = polygon([[88, 44], [92, 35], [108, 35], [112, 44]]);
  const feet = polygon([[84, 68], [80, 74], [120, 74], [116, 68]]);
  const beam = polygon([[94, 35], [44, 0], [156, 0], [106, 35]]);
  const outline = new Path2D();
  for (const part of [box, lens, feet]) outline.addPath(part);

  addTagged(kit, {
    tag: 'imagined',
    x: x - width / 2,
    y: y - height + 1,
    width,
    height,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      const light = context.createLinearGradient(0, 35, 0, 0);
      light.addColorStop(0, css(rgb(METAL.lamp), 0.4));
      light.addColorStop(1, css(rgb(METAL.lamp), 0));
      context.fillStyle = light;
      context.fill(beam);
      plate(context, feet, METAL.shade);
      plate(context, box, METAL.shell);
      plate(context, lens, METAL.trim);
      context.fillStyle = METAL.glass;
      context.fillRect(85, 51, 18, 10);
      context.fillStyle = METAL.lamp;
      context.fillRect(107, 51, 4, 4);
      context.fillRect(113, 51, 4, 4);
    },
  });
}
