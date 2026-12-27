import { DEPTH, type DrawTarget } from '../kit';
import { paintPlanet, type PlanetLook } from '../planetDisc';
import { addLookout } from '../props';

/** Where it stands on the screen. It is so far away that it nearly keeps its place. */
const PLACE = { x: 742, y: 158, width: 112 };
/** Pictures are painted larger than needed, to look sharp. */
const SHARPNESS = 2;
/** It is on the other side of the sky than the star, so the star shines right on it. */
const LIGHT = { x: 0.3, y: 0.12, z: 1, color: '#ffdcb4' };
/** Nobody knows its colors, so in Reality View it is plain and pale. */
const PLAIN = ['#efe3da', '#efe3da'];

/** The next planet of the same star, at its closest. */
export const drawBigNeighbor: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures } = kit;
  addLookout(kit, x + 40, y, true);
  const size = PLACE.width * SHARPNESS;
  const picture = (look: PlanetLook): string =>
    pictures.paintSoft(size, size, (context) => paintPlanet(context, look, LIGHT));
  const colors = ['#c9a7c4', '#8f6f9e', '#e8cfd0', '#a98098', '#f0dcc8', '#7c5c8c'];
  const images = [
    stage.addPainted(scene.add.image(0, 0, picture({ seed: 'big neighbor', colors, waves: 0.34 })), DEPTH.skyObjects + 1),
    stage.addHonest(scene.add.image(0, 0, picture({ seed: 'big neighbor', colors: PLAIN, waves: 0 })), DEPTH.skyObjects + 1),
  ];
  for (const image of images) image.setScrollFactor(0).setDisplaySize(PLACE.width, PLACE.width);

  const place = { x: PLACE.x, y: PLACE.y };
  return {
    ring: () => ({ ...place, radius: PLACE.width / 2 + 12 }),
    update({ along }): void {
      place.x = PLACE.x - along * 60;
      for (const image of images) image.setPosition(place.x, place.y);
    },
  };
};
