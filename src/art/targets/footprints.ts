import { ringInWorld, type DrawTarget } from '../kit';
import { Trail } from '../trail';

/** Your own steps in soft dust. */
export const drawFootprints: DrawTarget = ({ kit, x, y }) => {
  const print = kit.pictures.paint(22, 11, (context) => {
    context.beginPath();
    context.roundRect(2, 2, 10.5, 5.6, 2.6);
    context.roundRect(14.4, 2, 5, 5.6, 2.4);
    // The bright rim keeps them visible on the dark ground of Reality View.
    context.lineWidth = 2.6;
    context.strokeStyle = '#ffd9a8';
    context.stroke();
    context.fillStyle = '#4a2030';
    context.fill();
  });
  const trail = new Trail(kit, { x, y }, { pictures: [print], reach: 300, most: 70, sink: 4.5 });
  return {
    ring: (moment) => ringInWorld(trail.middle.x, trail.middle.y, 46)(moment),
    update: (moment) => trail.update(moment),
  };
};
