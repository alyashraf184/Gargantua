import type { FlightPlan } from '../flight';
import { cancri55eFlight } from './cancri55e';
import { hd189733bFlight } from './hd189733b';
import { lhs1140bFlight } from './lhs1140b';
import { lp79118dFlight } from './lp79118d';
import { trappist1bFlight } from './trappist1b';
import { trappist1eFlight } from './trappist1e';
import { trappist1fFlight } from './trappist1f';
import { trappist1gFlight } from './trappist1g';
import { trappist1hFlight } from './trappist1h';

/** The way to each planet, by the planet's id. */
const FLIGHTS: Readonly<Record<string, FlightPlan>> = {
  'trappist-1e': trappist1eFlight,
  'trappist-1h': trappist1hFlight,
  'trappist-1g': trappist1gFlight,
  'trappist-1f': trappist1fFlight,
  'trappist-1b': trappist1bFlight,
  '55-cancri-e': cancri55eFlight,
  'lhs-1140-b': lhs1140bFlight,
  'lp-791-18-d': lp79118dFlight,
  'hd-189733-b': hd189733bFlight,
};

/** Without a flight, the ship takes the short way that needs no pilot. */
export const flightOf = (planetId: string): FlightPlan | undefined => FLIGHTS[planetId];
