import { drawKeepsake, KEEPSAKE_SIZE } from '../art/camp/keepsakes';
import { CAMPS, keepsakeId, type KeepsakeId } from '../data/camps';
import { el } from './dom';

const SCALE = 1.5;
/** Two dots for every pixel, so that it is sharp on large screens, too. */
const DOTS = 2;

/** A small picture of one of the things that Lima forgot, for menus. */
function pictureOf(id: KeepsakeId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const [width, height] = [(KEEPSAKE_SIZE.width + 8) * SCALE, (KEEPSAKE_SIZE.height + 8) * SCALE];
  Object.assign(canvas, { width: width * DOTS, height: height * DOTS });
  const pen = canvas.getContext('2d');
  pen?.scale(DOTS * SCALE, DOTS * SCALE);
  pen?.translate(KEEPSAKE_SIZE.width / 2 + 4, KEEPSAKE_SIZE.height + 4);
  if (pen) drawKeepsake(pen, id);
  return canvas;
}

/** One place for everything that she forgot. The empty ones only say where to look. */
export function forgottenThings(steps: ReadonlySet<string>, nameOf: (planetId: string) => string | undefined): HTMLElement {
  const places = CAMPS.map(({ planetId, keepsake }) => {
    const isFound = steps.has(keepsakeId(planetId));
    const name = isFound ? `${keepsake.name[0]!.toUpperCase()}${keepsake.name.slice(1)}` : 'Not found yet';
    return el(
      'li',
      { className: isFound ? 'forgotten__place' : 'forgotten__place forgotten__place--empty' },
      el('span', { className: 'forgotten__picture' }, isFound ? pictureOf(keepsake.id) : null),
      el('span', { className: 'forgotten__name', text: name }),
      el('span', { className: 'soft', text: nameOf(planetId) }),
    );
  });
  const count = CAMPS.filter(({ planetId }) => steps.has(keepsakeId(planetId))).length;
  return el(
    'section',
    { className: 'forgotten' },
    el('h3', { className: 'eyebrow', text: `Forgotten at her camps · ${count} of ${CAMPS.length}` }),
    el('ul', { className: 'forgotten__shelf' }, ...places),
  );
}
