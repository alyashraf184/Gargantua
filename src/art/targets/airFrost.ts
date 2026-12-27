import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { Random } from '../random';

/** Half the length of the frost. */
const HALF = 148;
const TALLEST = 58;
const FOG = { width: 250, height: 44 };
const CLOUDS = 5;

/** A tongue of frozen gas that creeps through the canyon, and the cold fog around it. */
export const drawAirFrost: DrawTarget = ({ kit, x, y }) => {
  const random = new Random('frozen air');
  const width = HALF * 2;
  const height = TALLEST + 16;
  /** Thick in the middle, with a round nose on the left, where it creeps to. */
  const heightAt = (across: number): number => {
    const t = across / width;
    return TALLEST * Math.min(1, (t * 5) ** 0.5) * (1 - t ** 3) * (0.8 + 0.2 * Math.sin(across / 23));
  };
  const outline = new Path2D();
  for (let across = 0; across <= width; across += 8) outline.lineTo(across, height - 8 - heightAt(across));
  outline.lineTo(width, height - 4);
  outline.lineTo(0, height - 4);
  outline.closePath();

  addTagged(kit, {
    tag: 'theory',
    x: x - HALF,
    y: y - height + 8,
    width,
    height,
    depth: DEPTH.targets - 6,
    outline,
    draw: (context) => {
      const ice = context.createLinearGradient(0, 0, 0, height);
      ice.addColorStop(0, '#ffffff');
      ice.addColorStop(0.4, '#dcf4f4');
      ice.addColorStop(1, '#8cc2cf');
      context.fillStyle = ice;
      context.fill(outline);
      context.save();
      context.clip(outline);
      // Every layer is the frost of one long night.
      for (let layer = 1; layer < 7; layer++) {
        context.beginPath();
        for (let across = 0; across <= width; across += 8) {
          context.lineTo(across, height - 8 - heightAt(across) * (1 - layer / 7.5) + Math.sin(across / 17 + layer) * 1.4);
        }
        context.lineWidth = layer % 2 ? 2.2 : 1.1;
        context.strokeStyle = css(rgb(layer % 3 === 0 ? '#a7a0d6' : '#6fb3bf'), 0.65);
        context.stroke();
      }
      for (let i = 0; i < 90; i++) {
        const across = random.between(4, width - 4);
        context.fillStyle = css(rgb('#ffffff'), random.between(0.4, 1));
        context.beginPath();
        context.arc(across, height - 8 - heightAt(across) * random.between(0.2, 0.98), random.between(0.7, 1.9), 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
      context.lineJoin = 'round';
      context.lineWidth = 2.4;
      context.strokeStyle = '#ffffff';
      context.stroke(outline);
    },
  });

  const cloud = new Path2D();
  cloud.ellipse(FOG.width / 2, FOG.height / 2, FOG.width / 2 - 3, FOG.height / 2 - 3, 0, 0, Math.PI * 2);
  const clouds = Array.from({ length: CLOUDS }, (_, i) => ({
    phase: i * 1.7,
    images: addTagged(kit, {
      tag: 'theory',
      x: 0,
      y: 0,
      ...FOG,
      // Some of the fog is in front of the boots.
      depth: i % 2 ? DEPTH.explorer + 1 : DEPTH.targets - 5,
      outline: cloud,
      draw: (context) => {
        context.setTransform(context.getTransform().scale(1, FOG.height / FOG.width));
        const middle = FOG.width / 2;
        const mist = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
        mist.addColorStop(0, css(rgb('#f6ffff'), 0.62));
        mist.addColorStop(0.5, css(rgb('#e4f8f6'), 0.32));
        mist.addColorStop(1, css(rgb('#e4f8f6'), 0));
        context.fillStyle = mist;
        context.fillRect(0, 0, FOG.width, FOG.width);
      },
    }).map((image) => image.setOrigin(0.5)),
  }));

  return {
    ring: ringInWorld(x - 20, y - 34, 70),
    update({ time }): void {
      const now = kit.isStill() ? 0 : time;
      clouds.forEach(({ images, phase }, i) => {
        const drift = Math.sin(now * 0.17 + phase) * 60;
        const place = x + (i / (CLOUDS - 1) - 0.5) * HALF * 1.3 + drift;
        const breath = 0.75 + 0.25 * Math.sin(now * 0.4 + phase * 2);
        for (const image of images) image.setPosition(place, y - 13 - (i % 3) * 7).setAlpha(breath);
      });
    },
  };
};
