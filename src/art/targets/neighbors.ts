import { SYSTEMS } from '../../data/planets';
import { innerNeighbors } from '../../logic/neighbors';
import { DEPTH, type DrawTarget } from '../kit';
import { paintPlanet, type PlanetLook } from '../planetDisc';
import { addLookout } from '../props';

/** They are drawn this many times wider than they would look. The logbook says so. */
const ENLARGED = 2.2;
/** Pixels on the screen for one degree of distance from the star. */
const SPREAD = 10.6;
/** All orbits lie almost in one plane, so the planets form a line in the sky. */
const LINE = { x: -0.968, y: -0.25 };
/** Pictures are painted larger than needed, to look sharp. */
const SHARPNESS = 2;

const LOOKS: Readonly<Record<string, readonly string[]>> = {
  b: ['#e0a27a', '#b86a50', '#e8c39a', '#8f4a44'],
  c: ['#e6c78e', '#c08a54', '#f0dfb4', '#9c6a48'],
  d: ['#a9c4cc', '#6d8fa6', '#d6e2de', '#4f6d8c'],
  e: ['#d98a66', '#8a4a58', '#f0b98a', '#5a3560'],
  f: ['#8fb0dc', '#5672ac', '#c3d6ee', '#4a5494'],
  g: ['#b79ad6', '#7d63a8', '#e3cdea', '#5d5a9e'],
};
/** Nobody knows their colors, so in Reality View they are plain and pale. */
const PLAIN = ['#efe3da', '#efe3da'];

/** The other planets of the same star, with sizes from real measurements. */
export const drawNeighbors: DrawTarget = ({ kit, x, y, world }) => {
  const { scene, stage, pictures, planet } = kit;
  addLookout(kit, x + 40, y, false);

  const system = SYSTEMS.find(({ id }) => id === planet.system);
  if (!system) throw new Error(`${planet.name} has no star system.`);
  const starWidth = world.star().radius * 2;

  const neighbors = innerNeighbors(planet, system).map((neighbor, i, all) => {
    // Two of the inner ones are on the far side of the star, for balance.
    const side = i === 1 || i === 2 ? -1 : 1;
    const offset = neighbor.farthestDegrees * SPREAD * side;
    const width = neighbor.widthInStars * starWidth * ENLARGED;
    const picture = (look: PlanetLook): string =>
      pictures.paint(Math.round(width * SHARPNESS), Math.round(width * SHARPNESS), (context) =>
        // This far to the side of the star, exactly half of a planet is lit.
        paintPlanet(context, look, { x: -LINE.x * side, y: -LINE.y * side, z: 0.12, color: '#ffd2ba' }),
      );
    const seed = `neighbor ${neighbor.name}`;
    const colors = LOOKS[neighbor.name] ?? all.map(() => '#a8a4b8');
    const images = [
      stage.addPainted(scene.add.image(0, 0, picture({ seed, colors, waves: 0.5 })), DEPTH.skyObjects + 1),
      stage.addHonest(scene.add.image(0, 0, picture({ seed, colors: PLAIN, waves: 0 })), DEPTH.skyObjects + 1),
    ];
    for (const image of images) image.setScrollFactor(0).setDisplaySize(width, width);
    return { offset, width, images };
  });

  const largest = neighbors.reduce((a, b) => (b.width > a.width ? b : a));
  const placeOf = (offset: number): { x: number; y: number } => {
    const star = world.star();
    return { x: star.x + LINE.x * offset, y: star.y + LINE.y * offset };
  };
  return {
    ring: () => ({ ...placeOf(largest.offset), radius: largest.width / 2 + 16 }),
    update(): void {
      for (const { offset, images } of neighbors) {
        const place = placeOf(offset);
        for (const image of images) image.setPosition(place.x, place.y);
      }
    },
  };
};
