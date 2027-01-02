/** The form of a noun that fits the count, e.g. "item" or "items". */
export function countNoun(count: number, one: string, many: string) {
  return count === 1 ? one : many;
}
