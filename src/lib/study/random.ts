/**
 * Random numbers that are always the same for a seed, so that a question does
 * not change when its page is opened again.
 */
export function seededRandom(seed: string) {
  // FNV-1a turns the text into a number, mulberry32 makes a sequence of it.
  let state = 0x811c9dc5;
  for (const character of seed) {
    state = Math.imul(state ^ character.codePointAt(0)!, 0x01000193);
  }

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
