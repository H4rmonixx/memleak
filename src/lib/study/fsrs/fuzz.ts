/**
 * Spreads reviews over nearby days, so that cards learned together do not
 * always come back together.
 */

/** Cards due in this many days, counting from today (0). */
export type DueCounts = {
  cards: ReadonlyMap<number, number>;
  /** Days on which the other direction of the same card is due. */
  otherSideDays: readonly number[];
};

export type Spread = {
  /** From 0 up to 1, the same until the card is answered. */
  random: number;
  due: DueCounts;
};

/** Each day of an interval in these ranges adds this much to the spread. */
const RANGES = [
  { from: 2.5, to: 7, factor: 0.15 },
  { from: 7, to: 20, factor: 0.1 },
  { from: 20, to: Infinity, factor: 0.05 },
];

/** Longer intervals are only spread, without looking at other cards. */
const MAX_BALANCED_DAYS = 90;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function spreadOf(interval: number) {
  if (interval < 2.5) {
    return 0;
  }
  return RANGES.reduce(
    (days, { from, to, factor }) =>
      days + factor * Math.max(Math.min(interval, to) - from, 0),
    1,
  );
}

/** The first and the last day that can be chosen. */
export function spreadBounds(
  interval: number,
  minimum: number,
  maximum: number,
): [number, number] {
  const least = Math.min(minimum, maximum);
  const days = clamp(interval, least, maximum);
  const spread = spreadOf(days);
  const lower = clamp(Math.round(days - spread), least, maximum);
  const upper = clamp(Math.round(days + spread), least, maximum);
  return [
    lower,
    upper === lower && upper > 2 && upper < maximum ? lower + 1 : upper,
  ];
}

/** Days next to the other direction of the card are less likely. */
function otherSideWeight(day: number, otherSideDays: readonly number[]) {
  return otherSideDays.reduce((weight, otherDay) => {
    const distance = Math.abs(day - otherDay);
    return distance > 5
      ? weight
      : weight * (distance === 0 ? 0.000001 : distance / 5);
  }, 1);
}

/** Days with fewer cards, and then earlier days, are more likely. */
function balancedDay(
  lower: number,
  upper: number,
  { random, due }: Spread,
): number {
  const weights: number[] = [];
  for (let day = lower; day <= upper; day += 1) {
    const cards = due.cards.get(day) ?? 0;
    weights.push(
      cards === 0
        ? 1
        : cards ** -2.15 *
            day ** -3 *
            otherSideWeight(day, due.otherSideDays),
    );
  }

  let rest = random * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, weight] of weights.entries()) {
    rest -= weight;
    if (rest < 0) {
      return lower + index;
    }
  }
  return upper;
}

/** Turns an exact interval into a number of days; null does not spread it. */
export function spreadInterval(
  interval: number,
  minimum: number,
  maximum: number,
  spread: Spread | null,
) {
  if (!spread) {
    return clamp(Math.round(interval), Math.min(minimum, maximum), maximum);
  }
  const [lower, upper] = spreadBounds(interval, minimum, maximum);
  if (
    Math.trunc(interval) <= MAX_BALANCED_DAYS &&
    minimum <= MAX_BALANCED_DAYS
  ) {
    return balancedDay(lower, upper, spread);
  }
  return Math.floor(lower + spread.random * (1 + upper - lower));
}

/** The least interval that does not undo the progress of the previous one. */
export function leastInterval(
  interval: number,
  previousInterval: number,
  maximum: number,
) {
  if (Math.round(interval) > previousInterval) {
    return previousInterval + 1;
  }
  const [, upper] = spreadBounds(interval, 1, maximum);
  return previousInterval <= upper ? previousInterval : 0;
}

/** Steps of learning are up to 25%, at most 5 minutes, longer. */
export function spreadSeconds(seconds: number, random: number) {
  return (
    seconds + Math.floor(random * Math.floor(Math.min(seconds * 0.25, 300)))
  );
}
