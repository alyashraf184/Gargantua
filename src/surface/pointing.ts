import type { Moment } from '../art/kit';
import { VIEW } from '../config/tuning';
import type { Pointer } from '../ui/goalArrow';
import { onScreen } from '../view';

/** This much of the edge of the screen counts as "not really visible". */
const EDGE = 50;
/** Most goals are about this tall. */
const GOAL_HEIGHT = 60;
/** The explorer is 44 pixels tall, and that is a bit less than two meters. */
const PIXELS_PER_METER = 25;
/** Nobody can judge a distance better than this. */
const STEP_METERS = 5;
/** Whoever is this close does not need a sign any more. */
const CLOSE = 70;
/** A sign that would leave the picture stays at its upper edge, below the goal bar. */
const HIGHEST_SIGN = 100;

/** A place to go to. */
export interface Place {
  x: number;
  y: number;
  word: string;
  /** How far above it the sign has to be. */
  height?: number;
  isUrgent?: boolean;
  /** True if nobody should see exactly where it is. */
  isSecret?: boolean;
}

export const NOWHERE: Pointer = { side: undefined, word: '', isUrgent: false };

/** How to get there: an arrow at the edge, or a sign right above it. */
export function pointTo(moment: Moment, { x, y, word, height = 100, isUrgent = false, isSecret = false }: Place): Pointer {
  const { explorer } = moment;
  const far = Math.hypot(x - explorer.x, y - explorer.y);
  const meters = Math.max(STEP_METERS, Math.round(far / PIXELS_PER_METER / STEP_METERS) * STEP_METERS);
  const spot = onScreen(moment, x, y);
  const there = { word, isUrgent, meters, spot };
  if (spot.x < EDGE) return { ...there, side: 'left' };
  if (spot.x > VIEW.width - EDGE) return { ...there, side: 'right' };
  if (spot.y < 0) return { ...there, side: 'up' };
  if (spot.y - GOAL_HEIGHT > VIEW.height) return { ...there, side: 'down' };
  if (isSecret || far < CLOSE) return NOWHERE;
  return { ...there, side: undefined, spot: { x: spot.x, y: Math.max(HIGHEST_SIGN, spot.y - height) } };
}
