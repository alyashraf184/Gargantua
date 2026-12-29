import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import * as flightMessages from '../src/data/flightMessages';
import { flightOf } from '../src/data/flights';
import { PLANETS } from '../src/data/planets';

/** The numbers in the texts have their own tests. This is about good writing. */

/** Everything that has to be true for each text in the game. */
function expectGoodWriting(text: string): void {
  expect(text, text).toMatch(/[.!?]$/);
  expect(text, text).not.toMatch(/ {2}|—|\d°C/);
}

describe('the writing', () => {
  it('uses the readable signs for minus and degrees everywhere', () => {
    for (const planet of PLANETS) {
      const texts = planet.targets.flatMap((target) => [...target.story, target.compare, target.clue]);
      [planet.intro, planet.temperature.note, ...planet.notes, ...planet.artNotes, ...texts].forEach(expectGoodWriting);
    }
  });

  it('is just as careful in the adventures', () => {
    for (const { id } of PLANETS) {
      const adventure = adventureOf(id);
      if (!adventure) continue;
      const { mission, dangers } = adventure;
      const spoken = [mission.thanks, ...mission.steps.flatMap(({ radio }) => radio ?? [])];
      [...spoken, ...dangers.map((note) => note.text)].forEach(expectGoodWriting);
      // These have to fit into a small box, and are read while running.
      // One short sentence is enough. The mission says the rest.
      for (const text of spoken) {
        expect(text.length, text).toBeLessThan(56);
        expect(text.match(/[.!?]/g), text).toHaveLength(1);
      }
      // One line on the card of the star map, or two at most.
      expect(adventure.brief.news.length).toBeLessThan(40);
      for (const { text } of mission.steps) expect(text.length, text).toBeLessThan(44);
    }
  });

  it('is just as careful on the way to a planet', () => {
    for (const { id } of PLANETS) {
      const flight = flightOf(id);
      if (!flight) continue;
      const spoken = flight.legs.flatMap(({ radio, parts }) => [radio, ...parts.flatMap((part) => part.radio ?? [])]);
      [flight.arrival, ...spoken, ...flight.notes.map(({ text }) => text)].forEach(expectGoodWriting);
      for (const text of spoken) expect(text.length, text).toBeLessThan(100);
    }
    const { CRASHES, FROM_THE_STONE, FROM_THE_START, AUTOPILOT_OFFER, praiseFor } = flightMessages;
    const praises = [0, 1, 4, 9].map(praiseFor);
    expect(new Set(praises).size).toBe(praises.length);
    [...Object.values(CRASHES).flat(), FROM_THE_STONE, FROM_THE_START, AUTOPILOT_OFFER, ...praises].forEach(expectGoodWriting);
  });
});
