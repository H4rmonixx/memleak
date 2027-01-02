/**
 * The FSRS-6 memory model with the same formulas and default parameters as the
 * `fsrs` 6.6.2 library used by Anki. The README explains every formula.
 */

export const RATINGS = ["again", "hard", "good", "easy"] as const;

export type Rating = (typeof RATINGS)[number];

/** What FSRS knows about a card. */
export type Memory = {
  /** Days until the chance of recall falls to 90%. */
  stability: number;
  /** From 1 (easy) to 10 (hard). */
  difficulty: number;
};

/** w0–w20, fitted by the authors of FSRS to reviews of many people. */
export const DEFAULT_PARAMETERS: readonly number[] = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666,
  0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658,
  0.1542,
];

const MIN_STABILITY = 0.001;
const MAX_STABILITY = 36500;
const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 10;

type Parameters = readonly number[];

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

/** Again is 1 and easy is 4, as in the formulas. */
function gradeOf(rating: Rating) {
  return RATINGS.indexOf(rating) + 1;
}

/** Makes the chance of recall exactly 90% after `stability` days. */
function curveFactor(w: Parameters) {
  return 0.9 ** (-1 / w[20]!) - 1;
}

/** The chance of recall, from 0 to 1, after the given number of days. */
export function retrievability(
  days: number,
  stability: number,
  w: Parameters = DEFAULT_PARAMETERS,
) {
  return (1 + curveFactor(w) * (days / stability)) ** -w[20]!;
}

/** Days, with a fraction, until the chance of recall falls to `retention`. */
export function intervalFor(
  stability: number,
  retention: number,
  w: Parameters = DEFAULT_PARAMETERS,
) {
  return (stability / curveFactor(w)) * (retention ** (-1 / w[20]!) - 1);
}

function firstDifficulty(grade: number, w: Parameters) {
  return w[4]! - Math.exp(w[5]! * (grade - 1)) + 1;
}

function nextDifficulty(difficulty: number, grade: number, w: Parameters) {
  const change = -w[6]! * (grade - 3);
  // The closer to 10, the smaller the change.
  const damped = difficulty + (change * (10 - difficulty)) / 9;
  // A small step back towards the difficulty of an easy card.
  return w[7]! * (firstDifficulty(4, w) - damped) + damped;
}

function stabilityAfterRecall(
  { stability, difficulty }: Memory,
  recall: number,
  rating: Rating,
  w: Parameters,
) {
  const growth =
    Math.exp(w[8]!) *
    (11 - difficulty) *
    stability ** -w[9]! *
    (Math.exp((1 - recall) * w[10]!) - 1) *
    (rating === "hard" ? w[15]! : 1) *
    (rating === "easy" ? w[16]! : 1);
  return stability * (1 + growth);
}

function stabilityAfterForgetting(
  { stability, difficulty }: Memory,
  recall: number,
  w: Parameters,
) {
  const forgotten =
    w[11]! *
    difficulty ** -w[12]! *
    ((stability + 1) ** w[13]! - 1) *
    Math.exp((1 - recall) * w[14]!);
  return Math.min(forgotten, stability / Math.exp(w[17]! * w[18]!));
}

function stabilityOnSameDay(stability: number, grade: number, w: Parameters) {
  const change =
    Math.exp(w[17]! * (grade - 3 + w[18]!)) * stability ** -w[19]!;
  return stability * (grade >= 2 ? Math.max(change, 1) : change);
}

/**
 * The memory after an answer. `elapsedDays` counts whole days since the
 * previous answer; zero means the same day. A new card has no memory yet.
 */
export function nextMemory(
  memory: Memory | null,
  rating: Rating,
  elapsedDays: number,
  w: Parameters = DEFAULT_PARAMETERS,
): Memory {
  const grade = gradeOf(rating);
  let stability: number;
  let difficulty: number;

  if (memory === null) {
    stability = w[grade - 1]!;
    difficulty = firstDifficulty(grade, w);
  } else {
    const recall = retrievability(elapsedDays, memory.stability, w);
    stability =
      elapsedDays === 0
        ? stabilityOnSameDay(memory.stability, grade, w)
        : rating === "again"
          ? stabilityAfterForgetting(memory, recall, w)
          : stabilityAfterRecall(memory, recall, rating, w);
    difficulty = nextDifficulty(memory.difficulty, grade, w);
  }

  return {
    stability: clamp(stability, MIN_STABILITY, MAX_STABILITY),
    difficulty: clamp(difficulty, MIN_DIFFICULTY, MAX_DIFFICULTY),
  };
}

function roundTo(value: number, places: number) {
  return Math.round(value * 10 ** places) / 10 ** places;
}

/** The precision Anki saves, so that later intervals are the same as there. */
export function savedMemory({ stability, difficulty }: Memory): Memory {
  return {
    stability: roundTo(stability, 4),
    difficulty: roundTo(difficulty, 3),
  };
}
