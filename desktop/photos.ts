import path from 'node:path';
import { HOME } from './gameFiles.js';

/** What a download looks like from the outside. */
export interface Download {
  url: string;
  mime: string;
  name: string;
}

/** Our own page makes photos out of thin air, so their address begins like this. */
const OWN_BLOB = `blob:${new URL(HOME).protocol}//`;
/** See photoName() in src/ui/photoPrint.ts. Nothing else, and above all no slashes or dots that lead elsewhere. */
const PHOTO_NAME = /^gargantua-[a-z0-9-]+\.png$/;

/**
 * Where a photo is saved: in the Pictures folder, in a folder of its own.
 *
 * @returns undefined for everything that is not a photo of our game. Nothing else may
 * ever be written to the disk.
 */
export function photoPath(pictures: string, { url, mime, name }: Download): string | undefined {
  const isOurs = url.startsWith(OWN_BLOB) && mime === 'image/png' && PHOTO_NAME.test(name);
  return isOurs ? path.join(pictures, 'Gargantua', name) : undefined;
}
