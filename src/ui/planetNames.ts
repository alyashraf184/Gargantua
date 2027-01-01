import { PLANETS } from '../data/planets';

/** This space looks like any other, but no line ever breaks there. */
const STICKY_SPACE = '\u00a0';
/** Nobody can see this. It only says that no line may break here. */
const GLUE = '\u2060';

/** A line break inside of a name looks like a mistake: "TRAPPIST-", and below it "1 b". */
export function keepNamesTogether(text: string): string {
  return PLANETS.reduce((result, { name }) => result.split(name).join(sticky(name)), text);
}

const sticky = (name: string): string => name.replace(/ /g, STICKY_SPACE).replace(/-/g, `-${GLUE}`);
