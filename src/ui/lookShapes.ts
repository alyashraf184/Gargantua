import type { TargetLook } from '../data/types';

/**
 * One small drawing for every scan target, on a grid of 100 x 100.
 * The commands are explained in ui/alphabet.ts.
 */

export interface LookPart {
  path: string;
  color: string;
  /** True for something thin, like a wire. False for a filled shape. */
  isLine?: boolean;
}

export interface LookShape {
  /** Drawn in this order, so later parts cover earlier ones. */
  parts: readonly LookPart[];
  /** Extra inner lines for the wireframe version. */
  wire: string;
}

/** A full circle written as a path. */
const disc = (x: number, y: number, radius: number): string =>
  `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;

const shape = (color: string, path: string): LookPart => ({ color, path });
const line = (color: string, path: string): LookPart => ({ color, path, isLine: true });

export const LOOKS: Readonly<Record<TargetLook, LookShape>> = {
  star: {
    parts: [
      shape(
        '#7a2f38',
        'M50 8Q56 27 68 19Q67 33 86 29Q73 44 86 50Q73 56 86 71Q67 67 68 81Q56 73 50 92Q44 73 32 81Q33 67 14 71Q27 56 14 50Q27 44 14 29Q33 33 32 19Q44 27 50 8Z',
      ),
      shape('#c9502f', disc(50, 50, 26)),
      shape('#ee8350', disc(48, 49, 18)),
      shape('#ffc48f', disc(46, 48, 9)),
    ],
    wire: 'M24 50H76M50 24V76M32 32L68 68M68 32L32 68',
  },
  footprints: {
    parts: [
      shape('#c98a78', 'M19 59C15 44 20 33 29 33S42 45 39 59C38 65 20 65 19 59Z'),
      shape('#c98a78', 'M21 71H38C40 80 36 86 30 86S19 80 21 71Z'),
      shape('#e0a78c', 'M59 40C55 25 60 14 69 14S82 26 79 40C78 46 60 46 59 40Z'),
      shape('#e0a78c', 'M61 52H78C80 61 76 67 70 67S59 61 61 52Z'),
      line('#5a2f3c', 'M22 44H37M20 52H39M62 25H77M60 33H79'),
    ],
    wire: 'M29 33V86M69 14V67',
  },
  sunset: {
    parts: [
      shape('#e8734a', 'M26 58A24 24 0 0 1 74 58Z'),
      line('#ffb27a', 'M50 25V16M33 30L27 22M67 30L73 22M21 42L12 37M79 42L88 37'),
      line('#c4627a', 'M10 58H90M22 67H78M32 76H68M42 85H58'),
    ],
    wire: 'M50 34V58M33 41L42 58M67 41L58 58',
  },
  'air-sampler': {
    parts: [
      line('#a9b6cc', 'M43 64L30 88M50 64V88M57 64L70 88'),
      shape('#d9e3f0', 'M31 20H63L52 44H42Z'),
      shape('#7f93b4', 'M36 44H64V60A6 6 0 0 1 58 66H42A6 6 0 0 1 36 60Z'),
      shape('#ffb27a', disc(50, 55, 5)),
      line('#8fd0ff', 'M71 22Q77 17 83 22T95 22M71 33Q77 28 83 33T95 33'),
    ],
    wire: 'M39 20L46 44M55 20L48 44M36 52H45M55 52H64',
  },
  crystals: {
    parts: [
      shape('#7a5fb8', 'M30 84L13 61L14 49L24 52L42 84Z'),
      shape('#7a5fb8', 'M70 84L87 59L86 47L76 50L58 84Z'),
      shape('#a58be0', 'M36 84L25 44L29 29L39 40L50 84Z'),
      shape('#a58be0', 'M64 84L75 42L71 27L61 38L50 84Z'),
      shape('#cdbdff', 'M42 84L39 32L50 12L61 32L58 84Z'),
    ],
    wire: 'M50 12V84M39 32L50 38L61 32M29 29L43 84M71 27L57 84M14 49L36 84M86 47L64 84',
  },
  'jump-arc': {
    parts: [
      shape('#4d6f9c', 'M8 74H34V88H15Q8 82 8 74Z'),
      shape('#4d6f9c', 'M66 74H92Q92 82 85 88H66Z'),
      line('#ffb27a', 'M22 68Q26 36 38 24M62 24Q74 36 78 68'),
      line('#f8f1e7', 'M46 46L38 40M54 46L62 40M47 56L42 65M53 56L59 63'),
      shape('#f8f1e7', 'M44 47Q44 41 50 41T56 47V57H44Z'),
      shape('#f8f1e7', disc(50, 33, 8.5)),
      shape('#27406b', 'M45 32Q50 27 56 32Q55 38 50 38T45 32Z'),
    ],
    wire: 'M8 74L34 88M34 74L15 88M66 74L85 88M92 74L66 88',
  },
  neighbors: {
    parts: [
      shape('#223a63', 'M6 76Q34 58 58 70T94 72V92H6Z'),
      shape('#8fc3dc', disc(34, 36, 15)),
      shape('#d98a62', disc(63, 25, 9)),
      shape('#c9b2e6', disc(77, 46, 7)),
      shape('#e6c08a', disc(57, 49, 5)),
      shape('#7fa8d0', disc(15, 55, 4)),
      shape('#e07f6a', disc(86, 27, 3.5)),
      line('#223a63', 'M24 30Q34 36 48 31M20 41Q34 47 47 42M55 24Q63 28 71 23'),
    ],
    wire: 'M34 21V51M19 36H49M63 16V34M54 25H72M20 68L34 92M58 70L50 92M76 73L80 92',
  },
  'orbit-rhythm': {
    parts: [
      line('#6f93bd', disc(50, 50, 24)),
      line('#a7c9e4', disc(50, 50, 38)),
      shape('#ee8350', disc(50, 50, 10)),
      shape('#ffb27a', `${disc(50, 26, 5)}${disc(70.8, 62, 5)}${disc(29.2, 62, 5)}`),
      shape('#e2f2f8', `${disc(12, 50, 6.5)}${disc(88, 50, 6.5)}`),
    ],
    wire: 'M12 50H88M50 12V88M23 23L77 77M77 23L23 77',
  },
  'frozen-ground': {
    parts: [
      shape('#3f6f9a', 'M10 60L30 74H68L90 58V68L68 86H30L10 70Z'),
      shape('#a9d6ea', 'M10 60L32 47H72L90 58L68 74H30Z'),
      line('#2c5480', 'M44 47L49 55L38 62L44 74M49 55L64 60L60 74M64 60L77 56'),
      line('#e2f2f8', 'M50 10V38M38 17L62 31M62 17L38 31'),
    ],
    wire: 'M30 74V86M68 74V86M49 74V86M32 47L30 74M72 47L68 74',
  },
  geyser: {
    parts: [
      line('#8fc3dc', 'M46 34Q32 10 20 44M54 34Q68 10 80 44'),
      line('#bfe0ee', 'M46 46Q38 32 32 56M54 46Q62 32 68 56'),
      shape('#e2f2f8', 'M43 66L47 18Q50 6 53 18L57 66Z'),
      shape('#8fc3dc', `${disc(19, 53, 3)}${disc(81, 53, 3)}${disc(31, 64, 2.5)}${disc(69, 64, 2.5)}`),
      shape('#5f8fb8', 'M18 88Q36 84 41 66H59Q64 84 82 88Z'),
    ],
    wire: 'M50 10V66M46 28L54 38L45 50L56 62M41 66L46 88M59 66L54 88M34 80H66',
  },
  'orbit-clock': {
    parts: [
      line('#7a4a3c', disc(50, 50, 37)),
      line('#e0a78c', 'M50 18V24M50 76V82M18 50H24M76 50H82M27.4 27.4L31.6 31.6M72.6 27.4L68.4 31.6M27.4 72.6L31.6 68.4M72.6 72.6L68.4 68.4'),
      line('#ff9a4a', 'M50 13A37 37 0 1 1 13 50'),
      shape('#ffcf7a', disc(50, 50, 13)),
      shape('#c4431f', disc(13, 50, 7)),
    ],
    wire: 'M50 13V87M13 50H87',
  },
  'boot-cracks': {
    parts: [
      line('#ff8a3c', 'M57 78L51 85L56 93M43 78L35 84L24 85M71 78L77 85L88 87'),
      shape('#e9d5c4', 'M33 14H57V38C59 46 80 45 82 60V66H33Z'),
      shape('#a8553f', 'M31 13H59V23H31Z'),
      shape('#6b4a48', 'M30 66H85V78H30Z'),
      line('#a8553f', 'M58 42L49 46M63 46L55 51'),
    ],
    wire: 'M33 40L57 38M33 66L57 38L82 60M44 66V78M58 66V78M72 66V78',
  },
  'lava-sea': {
    parts: [
      shape('#ffcf7a', `${disc(34, 32, 6)}${disc(60, 24, 8.5)}${disc(75, 41, 4)}`),
      shape('#e2562a', 'M8 56Q18 46 29 56T50 56T71 56T92 56Q92 72 82 82H18Q8 72 8 56Z'),
      shape('#ff9a4a', 'M12 70Q22 62 31 70T50 70T69 70T88 70Q82 86 68 92H32Q18 86 12 70Z'),
    ],
    wire: 'M29 56L31 70L32 92M50 56V92M71 56L69 70L68 92',
  },
  haze: {
    parts: [
      shape('#7a3a2c', 'M10 84A52 52 0 0 1 90 84Q74 92 50 92T10 84Z'),
      line('#ffb27a', 'M11 68A54 54 0 0 1 89 68'),
      line('#ffcf9a', 'M17 51A56 56 0 0 1 39 38M48 36A56 56 0 0 1 83 51'),
      line('#ffe3c2', 'M27 28Q33 22 39 28T51 26T63 27T75 25'),
    ],
    wire: 'M50 64V92M30 70L36 91M70 70L64 91',
  },
  'glass-spires': {
    parts: [
      shape('#2d2438', 'M22 88L17 55L27 29L35 58L38 88Z'),
      shape('#2d2438', 'M62 88L61 50L73 21L81 56L78 88Z'),
      shape('#4a3a58', 'M38 88L36 42L48 8L57 40L60 88Z'),
      shape('#4a3a58', 'M74 88L78 64L85 50L90 74L89 88Z'),
      line('#ffb27a', 'M48 8L47 52L50 88M73 21L70 58'),
    ],
    wire: 'M36 42L47 52L57 40M17 55L27 62L35 58M27 29L27 62L30 88M61 50L70 58L81 56M70 58V88M85 50L83 88',
  },
};
