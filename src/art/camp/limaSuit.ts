import { PAINTED_SUIT, type AstronautColors } from '../astronaut';
import { LIMA_COLORS } from './keepsakes';
import { CUSHIONS } from './teaThings';

/** Lima wears the colors that you know from her camps. And her hat, if somebody has brought it back. */
export const limaSuit = (hasHat: boolean): AstronautColors => ({
  ...PAINTED_SUIT,
  suit: LIMA_COLORS.cream,
  suitShade: '#bfa08f',
  trim: LIMA_COLORS.coral,
  visorShine: LIMA_COLORS.gold,
  cup: CUSHIONS.hers,
  scarf: LIMA_COLORS.coral,
  scarfTip: '#f09a80',
  ...(hasHat && { hat: '#f2dba0' }),
});
