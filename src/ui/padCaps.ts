/**
 * What a key is called on a game controller. Every key cap of the game knows both names,
 * and shows the one for whatever you hold in your hands. See padCaps.css.
 */
interface Cap {
  /** While playing. */
  game: string;
  /** In menus, if that is another button. */
  menu?: string;
}

const CAPS: Readonly<Record<string, Cap>> = {
  Space: { game: 'A', menu: 'RT' },
  E: { game: 'B', menu: 'A' },
  F: { game: 'X' },
  R: { game: 'Y' },
  L: { game: '⧉', menu: 'B' },
  P: { game: 'LB' },
  Q: { game: 'LB' },
  Enter: { game: 'RB', menu: 'A' },
  Esc: { game: '☰', menu: 'B' },
  Tab: { game: 'RB' },
  A: { game: '←' },
  D: { game: '→' },
  W: { game: '↑' },
  S: { game: '↓' },
  'Any key': { game: 'Any button' },
};

/** The same buttons on a PlayStation. */
const SHAPES: Readonly<Record<string, string>> = { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', RT: 'R2' };

const shapeOf = (name: string): string => SHAPES[name] ?? name;

/** Teaches a key cap its other names. For a cap that means something special, both names can be given. */
export function nameForPad(cap: HTMLElement, key: string, names: Cap | undefined = CAPS[key]): void {
  if (!names) return;
  const { game, menu = game } = names;
  Object.assign(cap.dataset, { pad: game, padMenu: menu, shape: shapeOf(game), shapeMenu: shapeOf(menu) });
}
