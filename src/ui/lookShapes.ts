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
  scale: {
    parts: [
      line('#a9b6b4', 'M34 50V78'),
      shape('#dfeee8', 'M18 76H84Q90 76 90 82T84 88H18Q12 88 12 82T18 76Z'),
      shape('#3f8f80', disc(34, 32, 24)),
      shape('#fbf7ea', disc(34, 32, 18.5)),
      line('#3a4a5c', 'M34 16V20M50 32H46M18 32H22M34 48V44M45 21L43 23M23 21L25 23M23 43L25 41M45 43L43 41'),
      line('#c4431f', 'M34 32L29 45'),
      shape('#c4431f', disc(34, 32, 3)),
    ],
    wire: 'M12 82H90M34 8V56M10 32H58M60 76V88',
  },
  'wind-gauge': {
    parts: [
      line('#a9b6b4', 'M50 40V92M50 70L34 92M50 70L66 92'),
      shape('#e2603f', 'M50 38L50 8Q66 10 68 22Z'),
      shape('#f0b04c', 'M50 38L76 23Q82 38 73 46Z'),
      shape('#7f78c8', 'M50 38L76 53Q66 66 55 63Z'),
      shape('#e2603f', 'M50 38L50 68Q34 66 32 54Z'),
      shape('#f0b04c', 'M50 38L24 53Q18 38 27 30Z'),
      shape('#7f78c8', 'M50 38L24 23Q34 10 45 13Z'),
      shape('#fbf7ea', disc(50, 38, 5)),
    ],
    wire: 'M50 8V68M24 23L76 53M76 23L24 53',
  },
  'air-frost': {
    parts: [
      shape('#8cc2cf', 'M8 84Q8 58 26 52Q42 44 58 54T92 76V84Z'),
      shape('#dcf4f4', 'M14 84Q16 66 32 61Q46 56 58 64T82 84Z'),
      line('#8f86c8', 'M20 76Q36 66 52 72T74 80'),
      line('#e8fbf6', 'M50 8V38M37 15.5L63 30.5M63 15.5L37 30.5'),
      line('#cfeee8', 'M16 90H46M56 92H88'),
    ],
    wire: 'M26 52L30 84M44 48L46 84M60 55L62 84M76 65L76 84',
  },
  'star-bite': {
    parts: [
      shape('#7a3a44', disc(50, 50, 42)),
      shape('#e8674a', disc(50, 50, 35)),
      shape('#ffb98a', disc(48, 50, 26)),
      shape('#21182f', disc(65, 42, 15.7)),
    ],
    wire: 'M8 50H92M50 8V92M49 42H81M65 26V58',
  },
  'kite-tree': {
    parts: [
      shape('#6a549c', 'M20 92Q30 84 30 66T38 34L43 35Q42 48 40 56Q48 46 52 30L57 31Q56 52 44 66Q42 82 54 92Z'),
      line('#efe6ff', 'M40 34Q52 34 60 22M54 30Q66 38 74 36M34 52Q22 40 18 30'),
      shape('#ffc95c', 'M58 24Q64 8 86 8Q82 28 58 24Z'),
      shape('#ff7f9d', 'M71 38Q78 24 96 30Q88 46 71 38Z'),
      shape('#7fe0c0', 'M20 32Q8 26 8 8Q28 12 20 32Z'),
    ],
    wire: 'M58 24L86 8M71 38L96 30M20 32L8 8M36 88V60',
  },
  'birthday-cake': {
    parts: [
      line('#ffd257', 'M26 58V46M38 58V46M50 38V24M62 58V46M74 58V46M42 38V26M58 38V26'),
      shape('#ff9a3c', 'M26 46Q21 41 26 35Q31 41 26 46ZM38 46Q33 41 38 35Q43 41 38 46ZM62 46Q57 41 62 35Q67 41 62 46ZM74 46Q69 41 74 35Q79 41 74 46ZM50 24Q45 18 50 11Q55 18 50 24ZM42 26Q37 21 42 15Q47 21 42 26ZM58 26Q53 21 58 15Q63 21 58 26Z'),
      shape('#9adbd2', 'M34 38H66V60H34Z'),
      shape('#ff9fb0', 'M18 58H82V84H18Z'),
      shape('#fffaf2', 'M18 58H82V66Q77 76 72 66Q66 74 61 66Q55 76 50 66Q44 74 39 66Q33 76 28 66Q22 74 18 66Z'),
      shape('#c3aeab', 'M8 84H92V91H8Z'),
    ],
    wire: 'M18 71H82M34 49H66M50 38V84M30 58V84M70 58V84',
  },
  'ice-pole': {
    parts: [
      shape('#bfe6ee', 'M4 74H96V94H4Z'),
      line('#8f9ab8', 'M52 44L26 76M52 44L78 76'),
      shape('#fffaf2', 'M46 6H58V88H46Z'),
      shape('#d6453c', 'M46 6H58V20H46ZM46 34H58V48H46ZM46 62H58V76H46Z'),
      shape('#f0b04c', 'M46 10L22 17L46 25Z'),
      shape('#ffd257', disc(16, 68, 8)),
    ],
    wire: 'M52 6V94M46 27H58M46 55H58M4 84H96',
  },
  'water-balls': {
    parts: [
      shape('#8f9ab8', 'M48 82H78L74 92H52ZM12 76H24L22 92H14Z'),
      shape('#2f7fb0', disc(62, 48, 35)),
      shape('#6fd0d8', disc(66, 43, 24)),
      shape('#d9fbf4', disc(72, 34, 8)),
      shape('#2f7fb0', disc(18, 70, 6)),
      shape('#d9fbf4', disc(20, 68, 2)),
    ],
    wire: 'M27 48H97M62 13V83M38 23Q62 60 88 24M12 70H24',
  },
  'warm-vents': {
    parts: [
      line('#e9b9a2', 'M28 40Q20 30 28 22T26 8M54 24Q62 16 55 6M76 46Q86 36 78 28T82 12'),
      shape('#6c4a68', 'M10 92L21 42H35L44 92Z'),
      shape('#6c4a68', 'M60 92L70 50H83L93 92Z'),
      shape('#8a5668', 'M32 92L47 26H61L74 92Z'),
      line('#ffb45c', 'M54 34L50 50L58 64L52 82M28 52L25 68L31 80M76 60L79 72L75 84'),
    ],
    wire: 'M10 92L93 92M47 26H61M40 60H67M21 42H35M70 50H83',
  },
  'glow-garden': {
    parts: [
      line('#4fa8a8', 'M50 92Q46 70 50 48M22 92Q26 78 22 64M78 92Q74 80 79 68'),
      shape('#ff9ae0', 'M50 48Q26 46 18 26Q38 26 50 48ZM50 48Q36 28 42 8Q56 24 50 48ZM50 48Q50 24 62 8Q66 30 50 48ZM50 48Q64 26 84 28Q74 46 50 48Z'),
      shape('#7dc4ff', 'M22 64Q8 62 5 50Q18 50 22 64ZM22 64Q18 48 25 42Q32 52 22 64ZM22 64Q30 52 40 54Q34 64 22 64Z'),
      shape('#7dffd8', 'M79 68Q66 66 62 56Q75 54 79 68ZM79 68Q75 54 81 46Q88 56 79 68ZM79 68Q86 56 96 58Q92 68 79 68Z'),
      shape('#fff0fa', disc(50, 46, 6)),
    ],
    wire: 'M50 48L18 26M50 48L42 8M50 48L62 8M50 48L84 28M22 64L25 42M79 68L81 46',
  },
  'sun-ring': {
    parts: [
      line('#a9b6cc', 'M50 80V92M34 94H66M50 8V78M15 43H85'),
      line('#e2643c', disc(50, 43, 34)),
      line('#ffb27a', disc(50, 43, 28)),
      shape('#ffe27a', disc(50, 43, 5)),
    ],
    wire: 'M50 8V92M15 43H85M34 94H66',
  },
  'frying-pan': {
    parts: [
      shape('#b0603f', 'M6 92L16 66L36 58H66L82 68L88 92Z'),
      shape('#e79a4b', 'M76 42L98 24L99 32L78 51Z'),
      shape('#544a60', 'M4 44H82Q80 64 60 64H26Q6 64 4 44Z'),
      shape('#2a2233', 'M4 44A39 11 0 0 1 82 44A39 11 0 0 1 4 44Z'),
      shape('#fffaf0', 'M16 45Q14 37 30 38Q42 33 56 38Q72 39 68 47Q58 53 46 50Q26 56 16 45Z'),
      shape('#ffb833', 'M32 44Q32 30 43 30T54 44Q43 49 32 44Z'),
    ],
    wire: 'M4 44H82M43 30V64M6 92H88M30 38L26 64M56 38L60 64',
  },
  'torn-blanket': {
    parts: [
      line('#c3aeab', 'M10 14V92M90 14V92M10 18Q50 32 90 18'),
      shape('#f4e9d8', 'M20 24Q50 32 80 24L82 70L72 82L62 72L50 86L38 74L28 84L18 74Z'),
      shape('#5f8fb8', 'M20 30Q50 38 80 30V40Q50 48 20 40Z'),
      shape('#d86a4c', 'M19 52Q50 60 81 52V62Q50 70 19 62Z'),
      shape('#2a1a25', disc(36, 44, 6)),
      shape('#2a1a25', disc(65, 58, 8)),
      shape('#2a1a25', disc(58, 36, 4)),
    ],
    wire: 'M20 40Q50 48 80 40M19 62Q50 70 81 62M35 28V78M65 28V72',
  },
  easel: {
    parts: [
      line('#b98464', 'M50 6L18 94M50 6L82 94M50 60V86'),
      shape('#f4e9d8', 'M16 14H84V68H16Z'),
      shape('#0b0812', 'M20 18H80V64H20Z'),
      shape('#c97a52', 'M20 58Q34 48 48 56Q64 49 80 57V64H20Z'),
      shape('#ee6238', disc(60, 34, 9)),
      shape('#ffa468', disc(58, 32, 5)),
      line('#f4f0ff', 'M28 26H29M38 40H39M44 24H45M74 48H75M32 48H33'),
    ],
    wire: 'M16 41H84M50 14V68M16 14L84 68M84 14L16 68',
  },
  'giant-footprint': {
    parts: [
      shape('#8c3f33', 'M4 66Q50 40 96 66Q92 94 50 94T4 66Z'),
      shape('#2a1018', 'M20 72A13 9 0 0 1 46 72A13 9 0 0 1 20 72Z'),
      shape('#2a1018', 'M40 66Q56 52 72 54Q66 66 44 70Z'),
      shape('#2a1018', 'M46 70Q66 66 88 71Q66 80 46 75Z'),
      shape('#2a1018', 'M42 76Q58 78 72 88Q56 90 40 80Z'),
      line('#c3aeab', 'M16 14V60M84 14V60'),
      shape('#e79a4b', 'M16 14L36 22L16 30ZM84 14L64 22L84 30Z'),
    ],
    wire: 'M4 66H96M33 72L72 54M33 72L88 71M33 72L72 88',
  },
  dumbbell: {
    parts: [
      line('#c3aeab', 'M32 48V92M68 48V92M22 92H42M58 92H78M32 76H68'),
      line('#f4e9d8', 'M6 56Q24 40 50 40T94 56'),
      shape('#3f9ea6', 'M22 24L30 22L36 66L28 68ZM78 24L70 22L64 66L72 68Z'),
      shape('#ff9c86', 'M12 34L20 31L26 68L18 71ZM88 34L80 31L74 68L82 71Z'),
    ],
    wire: 'M6 56Q24 40 50 40T94 56M32 48V92M68 48V92',
  },
  'bulls-eye': {
    parts: [
      line('#e79a4b', 'M36 50L20 94M64 50L80 94'),
      shape('#ffffff', disc(50, 42, 34)),
      shape('#8fd8dc', disc(50, 42, 25)),
      shape('#2f95b4', disc(50, 42, 16)),
      shape('#17567e', disc(50, 42, 8)),
      line('#ff8f7c', 'M50 42L86 28M80 22L88 27L84 36'),
    ],
    wire: 'M16 42H84M50 8V76M26 18L74 66M74 18L26 66',
  },
  sponge: {
    parts: [
      shape('#ffd25e', 'M10 84Q4 40 14 26Q50 14 86 24Q96 44 90 84Q50 92 10 84Z'),
      shape('#b8742f', disc(30, 40, 7)),
      shape('#b8742f', disc(56, 34, 5)),
      shape('#b8742f', disc(74, 48, 8)),
      shape('#8a5a3c', disc(46, 58, 8)),
      shape('#8a5a3c', disc(24, 68, 5)),
      shape('#8a5a3c', disc(68, 73, 5)),
      shape('#7fdcea', 'M94 62Q101 74 94 78Q87 74 94 62ZM6 66Q12 77 6 81Q0 77 6 66Z'),
    ],
    wire: 'M12 40H90M10 62H92M34 20V88M62 20V88',
  },
  'frozen-wave': {
    parts: [
      shape(
        '#3fa9bd',
        'M4 92C14 66 16 16 54 10C78 8 94 24 94 42L88 36L86 54L80 36L74 48L70 34C58 32 48 40 48 58C48 74 56 86 72 92Z',
      ),
      line('#c9f6f4', 'M18 90C28 60 28 26 58 20M34 90C40 62 40 38 62 28'),
      line('#ffffff', 'M22 40Q32 12 54 10Q80 8 92 32'),
    ],
    wire: 'M4 92L54 10L94 42M48 58L14 70M72 92L30 50',
  },
  'stone-dough': {
    parts: [
      shape('#a5603c', 'M20 50Q24 26 50 28Q76 26 80 50Q76 74 50 72Q24 74 20 50Z'),
      shape('#ee9a3a', 'M30 50Q34 36 50 37Q66 36 70 50Q66 64 50 63Q34 64 30 50Z'),
      shape('#fff0b0', 'M41 50Q43 45 50 45Q57 45 59 50Q57 55 50 55Q43 55 41 50Z'),
      shape('#f4e9d8', 'M4 34L26 36L34 44L24 46L18 50L24 54L34 56L26 64L4 66Z'),
      shape('#f4e9d8', 'M96 34L74 36L66 44L76 46L82 50L76 54L66 56L74 64L96 66Z'),
      shape('#c3aeab', 'M6 66H14V92H6ZM86 66H94V92H86Z'),
    ],
    wire: 'M18 50H82M50 28V72M4 50H18M82 50H96',
  },
  'toy-volcano': {
    parts: [
      shape('#8a6a4c', 'M14 74L34 50L44 22L56 22L66 50L86 74Z'),
      shape('#e4482e', 'M43 22H57L62 40Q58 48 55 38L51 56Q46 62 46 44L40 48Q37 40 43 22Z'),
      shape('#f4e9d8', 'M6 72H94V80H6Z'),
      shape('#c3aeab', 'M14 80H22V96H14ZM78 80H86V96H78Z'),
      shape('#ffb04a', disc(50, 10, 4)),
      shape('#ffb04a', disc(38, 14, 3)),
      shape('#ffb04a', disc(63, 13, 3)),
    ],
    wire: 'M14 74L50 22L86 74M34 50H66M24 62H76',
  },
  'big-neighbor': {
    parts: [
      shape('#8f6f9e', disc(50, 44, 34)),
      shape('#e8cfd0', 'M18 34Q50 44 82 32L84 42Q50 54 16 44Z'),
      shape('#c9a7c4', 'M20 58Q50 66 80 58Q74 70 62 76Q50 80 38 76Q26 70 20 58Z'),
      shape('#fff4dc', disc(88, 88, 4)),
    ],
    wire: 'M16 44H84M50 10V78M26 20Q50 44 26 68M74 20Q50 44 74 68',
  },
  umbrella: {
    parts: [
      shape('#b8b2c8', 'M26 28Q12 28 16 16Q22 8 32 12Q40 0 54 6Q62 0 70 8Q84 8 82 20Q80 28 70 28Z'),
      line('#9fe4f4', 'M30 34V42M44 32V38M58 32V38M72 34V42'),
      shape('#3f9ea6', 'M12 66Q18 44 50 42Q82 44 88 66Q78 58 69 66Q60 58 50 66Q40 58 31 66Q22 58 12 66Z'),
      shape('#ffe1b0', 'M50 42Q36 48 31 66Q40 58 50 66ZM50 42Q82 44 88 66Q78 58 69 66Q64 48 50 42Z'),
      line('#e79a4b', 'M50 66V88Q50 96 42 94Q38 92 40 88'),
    ],
    wire: 'M50 42V66M50 42L31 66M50 42L69 66M16 20H82',
  },
  'organ-pipes': {
    parts: [
      shape('#c9804a', 'M8 58H20V94H8Z'),
      shape('#e0b45a', 'M23 38H36V94H23Z'),
      shape('#a5603c', 'M39 12H54V94H39Z'),
      shape('#f0d48a', 'M57 30H70V94H57Z'),
      shape('#c9804a', 'M73 50H84V94H73Z'),
      line('#fff0dc', 'M46 8Q42 4 47 0M29 34Q25 28 30 24M63 26Q59 20 64 16'),
      shape('#24122a', 'M11 80H17V85H11ZM26 80H33V85H26ZM42 80H51V85H42ZM60 80H67V85H60ZM76 80H81V85H76Z'),
    ],
    wire: 'M8 70H20M23 56H36M39 34H54M39 60H54M57 50H70M73 68H84',
  },
  'paint-pots': {
    parts: [
      shape('#f4e9d8', 'M34 6L92 10L90 42L32 38Z'),
      shape('#7ab8f4', 'M40 14L50 15L49 31L39 30Z'),
      shape('#1f55c4', 'M56 15L66 16L65 32L55 31Z'),
      shape('#13296a', 'M72 16L82 17L81 33L71 32Z'),
      shape('#c3aeab', 'M6 62H34L30 92H10Z'),
      shape('#f4e9d8', 'M36 52H74L69 92H41Z'),
      shape('#c3aeab', 'M77 64H98L95 92H80Z'),
      shape('#8fd0ff', 'M4 62Q20 54 36 62Q36 72 31 70Q30 80 25 72Q20 68 15 70Q12 78 9 70Q4 70 4 62Z'),
      shape('#1f55c4', 'M34 52Q55 42 76 52Q76 66 70 62Q67 78 62 64Q55 60 50 64Q46 76 42 64Q34 64 34 52Z'),
      shape('#46a6b4', 'M75 64Q88 57 100 64Q99 72 95 70Q92 80 88 71Q82 68 80 72Q75 72 75 64Z'),
      line('#e79a4b', 'M60 48L70 22'),
    ],
    wire: 'M34 22L91 26M10 78H30M41 74H69M80 80H95',
  },
  'weather-vane': {
    parts: [
      line('#c3aeab', 'M46 94Q46 78 52 64'),
      shape('#c3aeab', 'M30 94L36 86H58L64 94Z'),
      shape('#e79a4b', 'M92 58H22V53L4 61L22 69V64H92Z'),
      shape('#5fc9bd', 'M58 36Q80 14 98 18Q84 28 68 40Q86 28 99 32Q86 40 68 46Q86 42 96 48Q78 56 58 48Z'),
      shape('#f0a45c', 'M30 18Q38 10 42 24Q48 38 70 36Q66 52 48 53Q28 52 28 32Z'),
      shape('#e2603f', 'M28 16L24 6L32 10L35 2L39 10L46 6L42 19Z'),
      shape('#f0c552', 'M29 22L16 27L29 31Z'),
      shape('#2b1a2e', disc(34, 24, 2.4)),
    ],
    wire: 'M28 32Q48 44 70 36M46 53V58M54 52V58',
  },
  'glass-chime': {
    parts: [
      line('#e79a4b', 'M10 94Q8 10 50 8Q92 10 90 94'),
      line('#f4e9d8', 'M17 28H83'),
      line('#c3aeab', 'M26 28V40M38 28V40M50 28V40M62 28V40M74 28V40'),
      shape('#8fe6d2', 'M22 40H30V64Q26 68 22 64Z'),
      shape('#ffd27a', 'M34 40H42V74Q38 78 34 74Z'),
      shape('#8fd0ff', 'M46 40H54V86Q50 90 46 86Z'),
      shape('#ff9db0', 'M58 40H66V79Q62 83 58 79Z'),
      shape('#c9b8ff', 'M70 40H78V69Q74 73 70 69Z'),
    ],
    wire: 'M22 52H30M34 56H42M46 62H54M58 58H66M70 54H78',
  },
  'rotten-egg': {
    parts: [
      line('#b9e05a', 'M34 20Q28 12 35 4M66 20Q60 11 67 3'),
      shape('#d8d08c', 'M50 10C68 10 80 38 78 56C74 74 26 74 22 56C20 38 32 10 50 10Z'),
      shape('#93a05a', `${disc(38, 32, 4)}${disc(62, 28, 5)}${disc(56, 54, 4)}`),
      line('#5c7a3a', 'M22 46L32 40L38 48L48 38L55 47L64 39L70 47L78 43'),
      shape('#e79a4b', 'M20 58Q50 70 80 58Q78 80 58 82L66 94H34L42 82Q22 80 20 58Z'),
      shape('#f4e9d8', 'M34 63L42 65V81Q36 80 34 76ZM58 65L66 63V76Q64 80 58 81Z'),
    ],
    wire: 'M50 10V38M42 82H58M30 24Q50 32 70 24',
  },
  'sky-lanterns': {
    parts: [
      shape('#ffb45a', disc(26, 42, 13)),
      shape('#ffd98a', disc(52, 28, 17)),
      shape('#ff9a6a', disc(78, 44, 12)),
      shape('#e79a4b', 'M44 7H60V13H44ZM20 26H32V31H20ZM72 29H84V34H72Z'),
      shape('#2b1a2e', `${disc(46, 27, 2.4)}${disc(58, 27, 2.4)}${disc(22, 41, 2)}${disc(30, 41, 2)}${disc(75, 43, 2)}${disc(82, 43, 2)}`),
      shape('#a5603c', 'M4 58Q50 72 96 58Q90 92 50 94Q10 92 4 58Z'),
      line('#f0d48a', 'M10 70Q34 84 58 72M34 90Q60 74 90 74M20 80Q44 72 72 88'),
    ],
    wire: 'M10 70Q34 84 58 72M34 90Q60 74 90 74M52 11V45',
  },
};
