import Phaser from 'phaser';
import { GRIP, MOVE } from '../../config/tuning';
import { relativeGravity } from '../../logic/gravity';
import { createBody } from '../../logic/walker';
import { css, rgb } from '../color';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';

const LIGHT = '#ffe9a8';
const ROOM = 30;
/** Seconds between two flights of the bead. */
const PAUSE = 1.1;

/**
 * A full-speed jump, drawn as a glowing curve that ends at the target. It uses
 * the same numbers as the explorer, so it is exactly the jump you can do here.
 */
export const drawJumpArc: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures, planet } = kit;
  const gravity = relativeGravity(planet.massEarths.value, planet.radiusEarths.value);
  const body = createBody(gravity, GRIP[planet.terrain]);
  const { takeoffSpeed } = MOVE;
  const airTime = (2 * takeoffSpeed) / body.gravity;
  const distance = body.walkSpeed * airTime;
  const height = takeoffSpeed ** 2 / (2 * body.gravity);
  /** Where the feet are, some seconds after takeoff. */
  const feetAt = (time: number): { x: number; y: number } => ({
    x: x - distance + body.walkSpeed * time,
    y: y - takeoffSpeed * time + (body.gravity * time * time) / 2,
  });

  const left = x - distance - ROOM;
  const top = y - height - ROOM;
  const curve = pictures.paint(distance + ROOM * 2, height + ROOM * 2, (context) => {
    context.translate(-left, -top);
    context.lineCap = 'round';
    for (const [width, opacity] of [[13, 0.1], [7, 0.18], [2.6, 0.95]] as const) {
      context.beginPath();
      for (let t = 0; t <= airTime; t += airTime / 60) {
        const feet = feetAt(t);
        context.lineTo(feet.x, feet.y);
      }
      context.lineWidth = width;
      context.strokeStyle = css(rgb(LIGHT), opacity);
      context.stroke();
    }
    // A small tick for every quarter of a second in the air.
    for (let t = 0.25; t < airTime; t += 0.25) {
      const feet = feetAt(t);
      const slope = Math.atan2(-takeoffSpeed + body.gravity * t, body.walkSpeed) + Math.PI / 2;
      context.beginPath();
      context.moveTo(feet.x - Math.cos(slope) * 7, feet.y - Math.sin(slope) * 7);
      context.lineTo(feet.x + Math.cos(slope) * 7, feet.y + Math.sin(slope) * 7);
      context.lineWidth = 2;
      context.strokeStyle = css(rgb(LIGHT), 0.8);
      context.stroke();
    }
  });
  stage.addMeasured(scene.add.image(left, top, curve).setOrigin(0), DEPTH.targets);

  const glow = pictures.paint(48, 48, (context) => {
    const light = context.createRadialGradient(24, 24, 0, 24, 24, 24);
    light.addColorStop(0, '#ffffff');
    light.addColorStop(0.22, css(rgb(LIGHT)));
    light.addColorStop(1, css(rgb(LIGHT), 0));
    context.fillStyle = light;
    context.fillRect(0, 0, 48, 48);
  });
  const bead = stage.addMeasured(
    scene.add.image(x, y, glow).setBlendMode(Phaser.BlendModes.ADD),
    DEPTH.targets + 1,
  );

  return {
    ring: ringInWorld(x, y - 40, 56),
    update({ time }): void {
      // The bead flies in real time, so it lands exactly when you would.
      const flight = kit.isStill() ? airTime / 2 : time % (airTime + PAUSE);
      const feet = feetAt(Math.min(airTime, flight));
      bead.setPosition(feet.x, feet.y);
      bead.setAlpha(flight <= airTime ? 1 : Math.max(0, 1 - (flight - airTime) * 2.5));
    },
  };
};
