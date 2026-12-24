import Phaser from 'phaser';
import { SYSTEMS } from '../../data/planets';
import { css, rgb } from '../color';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { addLookout } from '../props';

const HOURS = 24;
const DIAL = 70;
/** Size of the planet's orbit inside the dial. */
const ORBIT = 38;
/** One trip around the star takes this long on the clock, then it rests. */
const TRIP_SECONDS = 5;
const REST_SECONDS = 1.6;
/** Solar radii in one AU, the distance from Earth to the Sun. */
const SUNS_PER_AU = 215;
const LIGHT = '#fff0cf';
const YEAR = '#ffc04d';

/**
 * A clock of light with the 24 hours of an Earth day around it. The planet makes
 * one trip around its star while the hand moves on, and arrives before the day
 * is over. The star inside has its true size compared with the orbit.
 */
export const drawOrbitClock: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures, planet } = kit;
  addLookout(kit, x + 40, y, false);
  const system = SYSTEMS.find(({ id }) => id === planet.system);
  if (!system) throw new Error(`${planet.name} has no star system.`);
  const starRadius = (system.starRadiusSuns.value / SUNS_PER_AU / planet.orbitAu.value) * ORBIT;
  const share = Math.min(1, (planet.yearDays.value * 24) / HOURS);

  const middle = { x: x + 4, y: y - 322 };
  const width = (DIAL + 26) * 2;
  const face = pictures.paint(width, width, (context) => {
    context.translate(width / 2, width / 2);
    // A dark glass behind it, so it can be read in front of any sky.
    context.beginPath();
    context.arc(0, 0, DIAL + 20, 0, Math.PI * 2);
    context.fillStyle = css(rgb('#160d1c'), 0.88);
    context.fill();
    for (let hour = 0; hour < HOURS; hour++) {
      const angle = (hour / HOURS) * Math.PI * 2 - Math.PI / 2;
      const isBig = hour % 6 === 0;
      const from = DIAL + (isBig ? 3 : 7);
      context.beginPath();
      context.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      context.lineTo(Math.cos(angle) * (DIAL + 13), Math.sin(angle) * (DIAL + 13));
      context.lineWidth = isBig ? 3 : 1.5;
      context.strokeStyle = css(rgb(LIGHT), isBig ? 1 : 0.7);
      context.stroke();
    }
    context.beginPath();
    context.arc(0, 0, ORBIT, 0, Math.PI * 2);
    context.lineWidth = 1.5;
    context.strokeStyle = css(rgb(LIGHT), 0.55);
    context.stroke();
    const glow = context.createRadialGradient(0, 0, 0, 0, 0, starRadius * 2.2);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.44, '#ffe6a6');
    glow.addColorStop(0.48, css(rgb('#ffc765'), 0.5));
    glow.addColorStop(1, css(rgb('#ffb04a'), 0));
    context.fillStyle = glow;
    context.fillRect(-ORBIT, -ORBIT, ORBIT * 2, ORBIT * 2);
  });
  stage.addMeasured(scene.add.image(middle.x, middle.y, face), DEPTH.targets + 1);

  const pen = stage.addMeasured(scene.add.graphics(), DEPTH.targets + 2);
  const yearColor = Phaser.Display.Color.HexStringToColor(YEAR).color;
  const top = -Math.PI / 2;
  return {
    ring: ringInWorld(middle.x, middle.y, DIAL + 32),
    update({ time }): void {
      const now = kit.isStill() ? TRIP_SECONDS : time % (TRIP_SECONDS + REST_SECONDS);
      const trip = Math.min(1, now / TRIP_SECONDS);
      const hand = top + trip * share * Phaser.Math.TAU;
      const place = top + trip * Phaser.Math.TAU;
      pen.clear();
      pen.lineStyle(5, yearColor, 1);
      pen.beginPath();
      pen.arc(middle.x, middle.y, DIAL - 3, top, hand);
      pen.strokePath();
      pen.fillStyle(0xffffff, 1);
      pen.fillCircle(middle.x + Math.cos(hand) * (DIAL - 3), middle.y + Math.sin(hand) * (DIAL - 3), 4.5);
      pen.fillStyle(yearColor, 1);
      pen.fillCircle(middle.x + Math.cos(place) * ORBIT, middle.y + Math.sin(place) * ORBIT, 5.5);
    },
  };
};
