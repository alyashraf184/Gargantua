/** Things with a light of their own. The night does not make them any darker. See grandSky/nightfall.ts. */
const LIT = new WeakSet<object>();

export function keepBright<T extends object>(object: T): T {
  LIT.add(object);
  return object;
}

export const isSelfLit = (object: object): boolean => LIT.has(object);
