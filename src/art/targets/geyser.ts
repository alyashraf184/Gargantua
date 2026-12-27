import { addVent, Fountain, ICE_VENT } from '../fountain';
import { ringInWorld, type DrawTarget } from '../kit';

/** One sneeze and the rest after it, in seconds. */
const SPRAY = 2.6;
const REST = 2.9;

/** A fountain of icy water that goes off again and again. */
export const drawGeyser: DrawTarget = ({ kit, x, y }) => {
  const vent = addVent(kit, ICE_VENT, x + 42, y);
  const ring = ringInWorld(vent.x, y - 46, 74);
  // In an adventure, this geyser throws people into the air, so its water has to
  // follow the rules of the adventure. GeyserArt takes care of it.
  if (kit.adventure?.geysers?.some((it) => it.x === vent.x)) return { ring };

  const fountain = new Fountain(kit, vent, {
    height: 330,
    seconds: SPRAY,
    drops: 150,
    colors: ['#ffffff', '#d8f1ff', '#a9dcf7'],
  });
  /** 0 while it rests, 1 in the middle of a sneeze. */
  let strength = 0;
  return {
    ring,
    sound: { loop: 'geyser', strength: () => strength },
    update({ time }): void {
      strength = fountain.update(kit.isStill() ? SPRAY * 0.6 : time % (SPRAY + REST));
      if (kit.isStill()) strength = 0.6;
    },
  };
};
