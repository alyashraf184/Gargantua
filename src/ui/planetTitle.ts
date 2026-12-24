import { ARRIVAL } from '../config/tuning';
import { systemOf } from '../data/planets';
import type { Planet } from '../data/types';
import type { Services } from '../services';
import '../styles/planetTitle.css';
import { el } from './dom';
import { lettering } from './lettering';

/**
 * The big name that greets you on a planet. It goes away by itself.
 *
 * @returns a function that takes it away at once
 */
export function showPlanetTitle(app: Services, planet: Planet): () => void {
  const distance = Math.round(systemOf(planet).distanceLightYears.value);
  const title = el(
    'div',
    // The box in the corner says the name as well, so nobody needs to hear it twice.
    { className: 'planet-title', attributes: { 'aria-hidden': 'true' } },
    lettering(planet.name, { banded: true, animated: true }),
    el('p', { className: 'planet-title__nickname', text: planet.nickname }),
    el('p', { className: 'planet-title__distance', text: `about ${distance} light-years from home` }),
  );
  title.style.setProperty('--stay', `${ARRIVAL.nameSeconds}s`);
  const remove = app.ui.attach(title);
  const timer = window.setTimeout(remove, ARRIVAL.nameSeconds * 1000);
  return () => {
    window.clearTimeout(timer);
    remove();
  };
}
