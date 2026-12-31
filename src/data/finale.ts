import { SYSTEMS } from './systems';
import type { Source, Tag } from './types';

/**
 * The bonus entry at the very end of the game, and where its facts come from.
 *
 * It lives apart from the planets on purpose. It is not a planet, and it does not
 * count toward the scans.
 */

export const FINALE_SOURCES: Readonly<Record<string, Source>> = {
  esoM87: {
    name: 'ESO 2019, first image of a black hole (M87*)',
    url: 'https://www.eso.org/public/news/eso1907/',
  },
  esoSgrA: {
    name: 'ESO 2022, the black hole at the heart of our galaxy (Sagittarius A*)',
    url: 'https://www.eso.org/public/news/eso2208-eht-mw/',
  },
  esaGaia: {
    name: 'ESA, "Gaia DR4: Black holes"',
    url: 'https://www.cosmos.esa.int/web/gaia/dr4-black-holes',
  },
  mazeh2026: {
    name: 'Gaia Collaboration, Mazeh et al. 2026, accepted by Astronomy & Astrophysics',
    url: 'https://arxiv.org/abs/2612.04279',
  },
  nist2010: {
    name: 'NIST 2010, two clocks show how gravity changes time',
    url: 'https://www.nist.gov/news-events/news/2010/09/nist-pair-aluminum-atomic-clocks-reveal-einsteins-relativity-personal',
  },
};

/** One half of the final card. The halves never share a tag. */
export interface FinalePart {
  tag: Tag;
  /** Plain sentences, one per line. */
  story: readonly string[];
  /** Keys from the FINALE_SOURCES list. Only imagined things may have none. */
  sources: readonly string[];
}

export interface Finale {
  title: string;
  /** Said openly, so nobody goes looking for one more scan. */
  countNote: string;
  measured: FinalePart;
  imagined: FinalePart;
  /** One comparison with everyday life. */
  compare: string;
}

/** Light-years from Earth to the nearest known black hole, as of December 2026. */
export const NEAREST_BLACK_HOLE_LIGHT_YEARS = 650;

const longestTrip = Math.max(...SYSTEMS.map(({ distanceLightYears }) => distanceLightYears.value));

export const FINALE: Finale = {
  title: 'Gargantua',
  countNote: 'A bonus entry. It does not count toward your discoveries.',
  measured: {
    tag: 'measured',
    story: [
      'Black holes are real. Gravity pulls so hard there that not even light gets out, and telescopes have imaged the glowing ring around two of them.',
      `As of December 2026, the nearest one we know of is Gaia BH21, about ${NEAREST_BLACK_HOLE_LIGHT_YEARS} light-years away.`,
      'Time really runs slower where gravity is stronger. In 2010, a clock that was raised by only 33 cm ran a tiny bit faster.',
    ],
    sources: ['esoM87', 'esoSgrA', 'esaGaia', 'mazeh2026', 'nist2010'],
  },
  imagined: {
    tag: 'imagined',
    story: [
      'This one. We made Gargantua up, and Mira, and her tea.',
      'No black hole is known near these planets.',
      'And no ship that we can build could stay where one afternoon lasts forty years.',
    ],
    sources: [],
  },
  compare: `If your longest trip from Earth were a 1 km walk, Gaia BH21 would be about ${Math.round(NEAREST_BLACK_HOLE_LIGHT_YEARS / longestTrip)} km down the road.`,
};
