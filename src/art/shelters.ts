import type { Stretch } from '../data/types';
import type { Agate, AgateLook } from './agate';
import { css, rgb } from './color';
import type { Point } from './field';
import { DEPTH, type ArtKit, type Shade } from './kit';
import { addStone } from './land';
import type { Random } from './random';
import { pillar } from './stones';

/** From the ground to the underside of the roof. Tall enough to jump below it. */
const HEIGHT = 164;
const OVERHANG = 24;
/** The shade fades away at both ends, over this many pixels. */
const SOFT = 26;

export interface ShelterStone {
  roof: Agate;
  /** The dark wall at the back. */
  inside: Agate;
}

/**
 * Stone alcoves with a thick roof: the only cool places on a hot planet, and a
 * place to hide when the star flares up. Their dark inside covers exactly the
 * stretch where you are safe.
 *
 * @returns the darkness in all of them
 */
export function addShelters(
  kit: ArtKit,
  stone: ShelterStone,
  light: AgateLook['light'],
  random: Random,
): Shade[] {
  const { planet, adventure } = kit;
  const shelters = [...planet.layout.shelters, ...(adventure?.roofs ?? [])];
  return shelters.map((shelter) => addShelter(kit, stone, light, random, shelter));
}

function addShelter(
  kit: ArtKit,
  stone: ShelterStone,
  light: AgateLook['light'],
  random: Random,
  { from, to }: Stretch,
): Shade {
  const { terrain } = kit;
  const ground = Math.min(terrain.groundY(from), terrain.groundY(to));
  // The roof reaches further out on the side the light comes from, and is a
  // little higher there. A small shelter only gets a small roof.
  const reach = Math.min(HEIGHT * Math.abs(light.x / light.y) * 0.6, (to - from) * 0.5);
  const isLitFromLeft = light.x < 0;
  const [high, low] = [ground - HEIGHT - 12, ground - HEIGHT + 8];
  const left = { x: from - OVERHANG - (isLitFromLeft ? reach : 0), y: isLitFromLeft ? high : low };
  const right = { x: to + OVERHANG + (isLitFromLeft ? 0 : reach), y: isLitFromLeft ? low : high };
  const undersideAt = (x: number): number =>
    left.y + ((right.y - left.y) * (x - left.x)) / (right.x - left.x);

  const wall = [
    { x: from + 4, y: undersideAt(from) - 10 },
    { x: to - 4, y: undersideAt(to) - 10 },
    { x: to - 4, y: terrain.groundY(to) + 8 },
    { x: from + 4, y: terrain.groundY(from) + 8 },
  ];
  addStone(kit, stone.inside, wall, DEPTH.behindLand);
  for (const [x, width] of [[from + 6, 40], [to - 6, 46]] as const) {
    const post = pillar(random, x, undersideAt(x) - 8, terrain.groundY(x) + 10, width);
    addStone(kit, stone.roof, post, DEPTH.behindLand + 1);
  }
  addStone(kit, stone.roof, roof(random, left, right), DEPTH.behindLand + 2);
  return addShade(kit, { from, to }, ground);
}

/** A thick slab, a little higher on the side of the star. */
function roof(random: Random, left: Point, right: Point): Point[] {
  const steps = 7;
  const top: Point[] = [];
  const underside: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = left.x + (right.x - left.x) * t;
    const y = left.y + (right.y - left.y) * t;
    const thickness = 30 + Math.sin(t * Math.PI) ** 0.5 * 18;
    top.push({ x: x + random.between(-4, 4), y: y - thickness + random.between(-4, 4) });
    underside.push({ x: x + random.between(-4, 4), y: y + random.between(-3, 3) });
  }
  return [...top, ...underside.reverse()];
}

/** A shadow in front of everything, so whoever stands inside gets darker too. */
function addShade(kit: ArtKit, { from, to }: Stretch, ground: number): Shade {
  const { scene, stage, pictures } = kit;
  const top = ground - HEIGHT;
  const width = to - from;
  const picture = pictures.paint(width, HEIGHT + 40, (context) => {
    const shade = context.createLinearGradient(0, 0, 0, HEIGHT + 40);
    shade.addColorStop(0, css(rgb('#160d20'), 0.4));
    shade.addColorStop(HEIGHT / (HEIGHT + 40), css(rgb('#160d20'), 0.3));
    shade.addColorStop(1, css(rgb('#160d20'), 0));
    context.fillStyle = shade;
    context.fillRect(0, 0, width, HEIGHT + 40);
    // Soft ends, so walking in and out of the shade is not a hard line.
    context.globalCompositeOperation = 'destination-in';
    const ends = context.createLinearGradient(0, 0, width, 0);
    ends.addColorStop(0, css(rgb('#000000'), 0));
    ends.addColorStop(SOFT / width, css(rgb('#000000'), 1));
    ends.addColorStop(1 - SOFT / width, css(rgb('#000000'), 1));
    ends.addColorStop(1, css(rgb('#000000'), 0));
    context.fillStyle = ends;
    context.fillRect(0, 0, width, HEIGHT + 40);
  });
  const image = stage.addPainted(scene.add.image(from, top, picture).setOrigin(0), DEPTH.air - 1);
  return { image, top, bottom: ground };
}
