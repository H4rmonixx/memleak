import type { CardState } from "@/lib/study/fsrs/scheduler";
import type { Side } from "@/lib/study/games";
import { seededRandom } from "@/lib/study/random";

/** Chooses, like Anki, which cards are studied today and in what order. */

/** Learning cards due this soon are shown when nothing else is left. */
export const LEARN_AHEAD_SECONDS = 20 * 60;

export type QueueCard = {
  flashcardId: number;
  side: Side;
  /** Place of the item in the set. */
  position: number;
  state: CardState;
  /** Both null for a new card. */
  dueAt: Date | null;
  lastReviewedAt: Date | null;
};

/** Counters and extended limits of one day. */
export type DayProgress = {
  newStudied: number;
  /** Includes interdayStudied. */
  reviewsStudied: number;
  interdayStudied: number;
  extraNew: number;
  extraReviews: number;
};

export const EMPTY_DAY: DayProgress = {
  newStudied: 0,
  reviewsStudied: 0,
  interdayStudied: 0,
  extraNew: 0,
  extraReviews: 0,
};

/**
 * Which daily limit an answer counts towards. A step that ends on a later day
 * (`interday`) counts as a review; one within a day counts towards none.
 */
export type QueueKind = "new" | "review" | "interday" | "learning";

/** Days start at `dayStartsAt`; the next one starts at `dayEndsAt`. */
export type Today = { now: Date; dayStartsAt: Date; dayEndsAt: Date };

export type DailyLimits = {
  newCardsPerDay: number;
  maximumReviewsPerDay: number;
};

export type Queue<Item extends QueueCard> = {
  /** The card to show now. */
  next: { card: Item; kind: QueueKind } | null;
  /** Cards left for today. */
  counts: { new: number; learning: number; review: number };
  /** When the next learning card can be shown; null if none waits today. */
  nextLearningAt: Date | null;
};

/**
 * `isWholeDays` tells a step that ends on a later day, due at the start of
 * that day, from one that is due at an exact time.
 */
export function queueKind(
  card: Pick<QueueCard, "state" | "dueAt">,
  isWholeDays: (dueAt: Date) => boolean,
): QueueKind {
  if (card.state === "new" || card.state === "review") {
    return card.state;
  }
  return card.dueAt && isWholeDays(card.dueAt) ? "interday" : "learning";
}

/** Mixes the second list evenly into the first; `done` were shown before. */
export function intersperse<Item>(
  first: readonly Item[],
  second: readonly Item[],
  done: { first: number; second: number } = { first: 0, second: 0 },
): Item[] {
  const ratio =
    (first.length + done.first + 1) / (second.length + done.second + 1);
  const mixed: Item[] = [];
  let firstIndex = 0;
  let secondIndex = 0;
  while (firstIndex < first.length && secondIndex < second.length) {
    const isSecond =
      (done.second + secondIndex + 1) * ratio < done.first + firstIndex + 1;
    mixed.push(isSecond ? second[secondIndex++]! : first[firstIndex++]!);
  }
  return [...mixed, ...first.slice(firstIndex), ...second.slice(secondIndex)];
}

/** The earliest day first; cards of one day in an order random for today. */
function byDueDay<Item extends QueueCard>(cards: Item[], seed: string) {
  return cards
    .map((card) => ({
      card,
      dueAt: card.dueAt!.getTime(),
      random: seededRandom(`${seed}-${card.flashcardId}-${card.side}`)(),
    }))
    .sort((a, b) => a.dueAt - b.dueAt || a.random - b.random)
    .map(({ card }) => card);
}

export function buildQueue<Item extends QueueCard>(
  cards: readonly Item[],
  limits: DailyLimits,
  day: DayProgress,
  { now, dayStartsAt, dayEndsAt }: Today,
  isWholeDays: (dueAt: Date) => boolean,
): Queue<Item> {
  const groups: Record<QueueKind, Item[]> = {
    new: [],
    review: [],
    interday: [],
    learning: [],
  };
  let lastAnswered: Item | null = null;
  for (const card of cards) {
    if (card.state === "new" || card.dueAt! < dayEndsAt) {
      groups[queueKind(card, isWholeDays)].push(card);
    }
    if (
      card.lastReviewedAt &&
      card.lastReviewedAt > (lastAnswered?.lastReviewedAt ?? 0)
    ) {
      lastAnswered = card;
    }
  }

  // New cards also use up the limit of reviews, so extra ones extend it too.
  let reviewsLeft = Math.max(
    limits.maximumReviewsPerDay +
      (day.extraReviews - day.reviewsStudied) +
      (day.extraNew - day.newStudied),
    0,
  );
  const seed = String(dayStartsAt.getTime());
  const interday = byDueDay(groups.interday, seed).slice(0, reviewsLeft);
  reviewsLeft -= interday.length;
  const reviews = byDueDay(groups.review, seed).slice(0, reviewsLeft);
  reviewsLeft -= reviews.length;
  const newLeft = Math.min(
    Math.max(limits.newCardsPerDay + day.extraNew - day.newStudied, 0),
    reviewsLeft,
  );
  const newCards = groups.new
    // Chosen in the order of the set, then prompts before answers.
    .sort((a, b) => a.position - b.position || compareSides(a, b))
    .slice(0, newLeft)
    .sort((a, b) => compareSides(a, b) || a.position - b.position);

  const main = intersperse(
    intersperse(reviews, interday, {
      first: day.reviewsStudied - day.interdayStudied,
      second: day.interdayStudied,
    }),
    newCards,
    { first: day.reviewsStudied, second: day.newStudied },
  );

  const aheadUntil = new Date(now.getTime() + LEARN_AHEAD_SECONDS * 1000);
  const learning = groups.learning.sort(
    (a, b) => a.dueAt!.getTime() - b.dueAt!.getTime(),
  );
  const ready = learning.filter((card) => card.dueAt! <= aheadUntil);
  const waiting = learning[ready.length];

  let next = main[0] ?? null;
  const first = ready[0];
  if (first && (!next || first.dueAt! <= now)) {
    // The same card is not shown twice in a row if there is another one.
    next = !next && first === lastAnswered ? (ready[1] ?? first) : first;
  }

  return {
    next: next && { card: next, kind: queueKind(next, isWholeDays) },
    counts: {
      new: newCards.length,
      learning: ready.length + interday.length,
      review: reviews.length,
    },
    nextLearningAt: waiting
      ? new Date(waiting.dueAt!.getTime() - LEARN_AHEAD_SECONDS * 1000)
      : null,
  };
}

function compareSides(a: QueueCard, b: QueueCard) {
  return a.side === b.side ? 0 : a.side === "front" ? -1 : 1;
}
