import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import {
  leastInterval,
  spreadInterval,
  type Spread,
} from "@/lib/study/fsrs/fuzz";
import {
  DEFAULT_PARAMETERS,
  intervalFor,
  nextMemory,
  RATINGS,
  type Memory,
  type Rating,
} from "@/lib/study/fsrs/memory";

/** Decides, like Anki, what each answer does to a card. */

export type CardState = "new" | "learning" | "review" | "relearning";

export type Card = {
  state: CardState;
  /** Index of the current step; null outside of (re)learning. */
  learningStep: number | null;
  /** Null for a new card. */
  memory: Memory | null;
  /** The last interval in days. */
  scheduledDays: number;
  lapses: number;
};

export const NEW_CARD: Card = {
  state: "new",
  learningStep: null,
  memory: null,
  scheduledDays: 0,
  lapses: 0,
};

/** Seconds during learning, otherwise whole days. */
export type Interval = { seconds: number } | { days: number };

export type Outcome = {
  card: Card & { state: Exclude<CardState, "new">; memory: Memory };
  interval: Interval;
  /** The card has just been forgotten too many times. */
  isLeech: boolean;
};

export type SchedulerSettings = Pick<
  FsrsSessionSettings,
  | "desiredRetention"
  | "learningStepsSeconds"
  | "relearningStepsSeconds"
  | "maximumIntervalDays"
> & { parameters?: readonly number[] };

const DAY_SECONDS = 86_400;
const LEECH_LAPSES = 8;

/** At 8 lapses, and then after every 4 more. */
export function isLeechAt(lapses: number) {
  return lapses >= LEECH_LAPSES && (lapses - LEECH_LAPSES) % 4 === 0;
}

export function isLeech(lapses: number) {
  return lapses >= LEECH_LAPSES;
}

function wholeDays(interval: number) {
  return Math.max(Math.round(interval), 1);
}

/** Hard on the first step is longer than Again, but shorter than Good. */
function hardDelay(steps: readonly number[], step: number) {
  const current = steps[step]!;
  if (step > 0) {
    return current;
  }
  const next = steps[1];
  const delay =
    next === undefined
      ? Math.min(Math.floor((current * 3) / 2), current + DAY_SECONDS)
      : Math.floor((current + next) / 2);
  return delay > DAY_SECONDS
    ? Math.round(delay / DAY_SECONDS) * DAY_SECONDS
    : delay;
}

/** The step after an answer and its delay; null when learning is over. */
function nextStep(steps: readonly number[], step: number, rating: Rating) {
  if (steps.length === 0 || rating === "easy") {
    return null;
  }
  const current = Math.min(step, steps.length - 1);
  if (rating === "again") {
    return { step: 0, seconds: steps[0]! };
  }
  if (rating === "hard") {
    return { step: current, seconds: hardDelay(steps, current) };
  }
  const seconds = steps[current + 1];
  return seconds === undefined ? null : { step: current + 1, seconds };
}

/** What each of the four answers would do. */
export function nextOutcomes(
  card: Card,
  elapsedDays: number,
  settings: SchedulerSettings,
  spread: Spread | null,
): Record<Rating, Outcome> {
  const maximum = Math.max(settings.maximumIntervalDays, 1);
  const parameters = settings.parameters ?? DEFAULT_PARAMETERS;
  const isReview = card.state === "review";
  const wasLearned = isReview || card.state === "relearning";

  const memories = {} as Record<Rating, Memory>;
  const exact = {} as Record<Rating, number>;
  for (const rating of RATINGS) {
    memories[rating] = nextMemory(card.memory, rating, elapsedDays, parameters);
    exact[rating] = intervalFor(
      memories[rating].stability,
      settings.desiredRetention,
      parameters,
    );
  }

  const fuzzed = (interval: number, minimum = 1) =>
    spreadInterval(interval, clampMinimum(minimum, maximum), maximum, spread);

  function reviewDays(): Record<Rating, number> {
    const again = fuzzed(wholeDays(exact.again));
    if (!isReview) {
      return {
        again,
        hard: fuzzed(wholeDays(exact.hard)),
        good: fuzzed(wholeDays(exact.good)),
        easy: fuzzed(wholeDays(exact.easy), fuzzed(exact.good) + 1),
      };
    }
    // Each answer gives a longer interval than the one before it.
    const least = (rating: Rating) =>
      leastInterval(exact[rating], card.scheduledDays, maximum);
    const hard = fuzzed(exact.hard, least("hard"));
    const good = fuzzed(exact.good, Math.max(least("good"), hard + 1));
    const easy = fuzzed(exact.easy, Math.max(least("easy"), good + 1));
    // Not spread: with FSRS that happens when relearning is over.
    return { again: wholeDays(exact.again), hard, good, easy };
  }

  const days = reviewDays();
  const steps = wasLearned
    ? settings.relearningStepsSeconds
    : settings.learningStepsSeconds;

  function outcomeOf(rating: Rating): Outcome {
    const memory = memories[rating];
    const isLapse = isReview && rating === "again";
    const lapses = card.lapses + (isLapse ? 1 : 0);
    const isLearning = !isReview || isLapse;
    const step = card.learningStep ?? 0;

    let next = isLearning ? nextStep(steps, step, rating) : null;
    if (
      isLearning &&
      steps.length === 0 &&
      rating !== "easy" &&
      exact[rating] < 0.5
    ) {
      // Without steps, FSRS itself chooses an interval within the day.
      next = { step: 0, seconds: Math.floor(exact[rating] * DAY_SECONDS) };
    }

    return {
      card: {
        state: next ? (wasLearned ? "relearning" : "learning") : "review",
        learningStep: next ? next.step : null,
        memory,
        scheduledDays: !next
          ? days[rating]
          : wasLearned && rating === "again"
            ? wholeDays(exact.again)
            : card.scheduledDays,
        lapses,
      },
      interval: next ? { seconds: next.seconds } : { days: days[rating] },
      isLeech: isLapse && isLeechAt(lapses),
    };
  }

  return {
    again: outcomeOf("again"),
    hard: outcomeOf("hard"),
    good: outcomeOf("good"),
    easy: outcomeOf("easy"),
  };
}

function clampMinimum(minimum: number, maximum: number) {
  return Math.min(Math.max(minimum, 1), maximum);
}
