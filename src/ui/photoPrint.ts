import { STONE, agateSlice } from './agate';
import type { Planet } from '../data/types';
import { systemOf } from '../data/planets';

/** How a photo is framed. */
export const PHOTO_FRAMES = ['Postcard', 'Cinema', 'Plain'] as const;
export type PhotoFrame = (typeof PHOTO_FRAMES)[number];

const INK = '#2c1a30';
const PAPER = '#f7eedf';
const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

/** What stands on every photo. A picture that travels without its game should still be honest. */
export function captionOf(planet: Planet, isReality: boolean): { name: string; line: string } {
  const away = Math.round(systemOf(planet).distanceLightYears.value);
  return {
    name: `${planet.name}, ${planet.nickname}`,
    line: isReality
      ? `Reality View: only what is really known about this planet, about ${away} light-years away.`
      : `A real planet, about ${away} light-years away. The landscape is imagined.`,
  };
}

/** Puts a frame and a caption around a picture of the game. */
export async function printPhoto(shot: CanvasImageSource & { width: number; height: number }, planet: Planet, frame: PhotoFrame, isReality: boolean): Promise<HTMLCanvasElement> {
  const { width, height } = shot;
  const unit = width / 1280;
  const { name, line } = captionOf(planet, isReality);
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d')!;

  if (frame === 'Postcard') {
    const edge = 34 * unit;
    const foot = 92 * unit;
    canvas.width = width + edge * 2;
    canvas.height = height + edge + foot;
    pen.fillStyle = PAPER;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(shot, edge, edge);
    pen.strokeStyle = 'rgba(44, 26, 48, 0.35)';
    pen.lineWidth = unit;
    pen.strokeRect(edge, edge, width, height);
    pen.fillStyle = INK;
    pen.textBaseline = 'alphabetic';
    pen.font = `600 ${30 * unit}px ${SERIF}`;
    pen.fillText(name, edge, canvas.height - 48 * unit);
    pen.globalAlpha = 0.72;
    pen.font = `${15.5 * unit}px ${SANS}`;
    pen.fillText(line, edge, canvas.height - 21 * unit);
    pen.globalAlpha = 1;
    // A slice of the planet's own stone, like a stamp on a letter.
    const size = 66 * unit;
    pen.drawImage(await stoneOf(planet), canvas.width - edge - size, canvas.height - foot + (foot - size) / 2, size, size);
    pen.textAlign = 'right';
    pen.globalAlpha = 0.72;
    pen.font = `600 ${14 * unit}px ${SANS}`;
    pen.fillText('GARGANTUA', canvas.width - edge - size - 14 * unit, canvas.height - 40 * unit);
    return canvas;
  }

  canvas.width = width;
  canvas.height = height;
  pen.drawImage(shot, 0, 0);
  const bar = frame === 'Cinema' ? 78 * unit : 0;
  if (bar > 0) {
    pen.fillStyle = '#05040a';
    pen.fillRect(0, 0, width, bar);
    pen.fillRect(0, height - bar, width, bar);
  }
  // Light letters with a dark breath around them can be read on any sky.
  pen.textBaseline = 'alphabetic';
  pen.shadowColor = 'rgba(8, 5, 16, 0.95)';
  pen.shadowBlur = 9 * unit;
  pen.fillStyle = '#fbf2e4';
  const left = 26 * unit;
  if (frame === 'Cinema') {
    pen.font = `600 ${25 * unit}px ${SERIF}`;
    pen.fillText(name, left, height - 43 * unit);
    pen.globalAlpha = 0.75;
    pen.font = `${14.5 * unit}px ${SANS}`;
    pen.fillText(line, left, height - 19 * unit);
  } else {
    pen.globalAlpha = 0.85;
    pen.font = `600 ${14 * unit}px ${SANS}`;
    for (let i = 0; i < 2; i++) pen.fillText(`${planet.name}. ${line}`, left, height - 18 * unit);
  }
  return canvas;
}

/** The stone is a drawing made of text, so the browser first has to turn it into a picture. */
async function stoneOf(planet: Planet): Promise<HTMLImageElement> {
  const drawing = agateSlice(STONE[planet.terrain], planet.visitOrder * 1.9);
  drawing.setAttribute('width', '256');
  drawing.setAttribute('height', '256');
  drawing.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const address = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(drawing)], { type: 'image/svg+xml' }));
  const image = new Image();
  image.src = address;
  await image.decode();
  URL.revokeObjectURL(address);
  return image;
}

/** Such as "gargantua-trappist-1e-2027-01-01-0934.png". */
export function photoName(planet: Planet, now: Date): string {
  const two = (value: number): string => String(value).padStart(2, '0');
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return `gargantua-${planet.id}-${day}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}.png`;
}

/** Hands the picture over to the browser, which puts it into your downloads. */
export function savePhoto(photo: HTMLCanvasElement, name: string): Promise<boolean> {
  return new Promise((done) => {
    photo.toBlob((blob) => {
      if (!blob) return done(false);
      const address = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = address;
      link.download = name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(address), 10_000);
      done(true);
    }, 'image/png');
  });
}
