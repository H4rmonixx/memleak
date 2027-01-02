import assert from "node:assert/strict";
import test from "node:test";
import {
  buildQueue,
  EMPTY_DAY,
  intersperse,
  type DayProgress,
  type QueueCard,
} from "./queue";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const NOW = new Date("2027-01-10T12:00:00Z");
const TODAY = {
  now: NOW,
  dayStartsAt: new Date("2027-01-10T04:00:00Z"),
  dayEndsAt: new Date("2027-01-11T04:00:00Z"),
};
const LIMITS = { newCardsPerDay: 20, maximumReviewsPerDay: 200 };

const isWholeDays = (dueAt: Date) =>
  (dueAt.getTime() - TODAY.dayStartsAt.getTime()) % DAY === 0;

function queueOf(
  cards: QueueCard[],
  limits: Partial<typeof LIMITS> = {},
  day: Partial<DayProgress> = {},
) {
  return buildQueue(
    cards,
    { ...LIMITS, ...limits },
    { ...EMPTY_DAY, ...day },
    TODAY,
    isWholeDays,
  );
}

let nextId = 1;

function newCard(position: number, side: "front" | "back" = "front") {
  return {
    flashcardId: position + 1000,
    side,
    position,
    state: "new",
    dueAt: null,
    lastReviewedAt: null,
  } satisfies QueueCard;
}

function dueInDays(days: number, state: QueueCard["state"] = "review") {
  return {
    ...newCard(nextId++),
    state,
    dueAt: new Date(TODAY.dayStartsAt.getTime() + days * DAY),
    lastReviewedAt: new Date(NOW.getTime() - 3 * DAY),
  } satisfies QueueCard;
}

/** In learning, due in this many minutes. */
function dueIn(minutes: number, answeredMinutesAgo = 5) {
  return {
    ...newCard(nextId++),
    state: "learning",
    dueAt: new Date(NOW.getTime() + minutes * MINUTE),
    lastReviewedAt: new Date(NOW.getTime() - answeredMinutesAgo * MINUTE),
  } satisfies QueueCard;
}

const times = <Item>(count: number, create: (index: number) => Item) =>
  Array.from({ length: count }, (_, index) => create(index));

test("counts only what is due today, within the limits", () => {
  const cards = [
    ...times(30, (position) => newCard(position)),
    ...times(4, () => dueInDays(0)),
    dueInDays(-7),
    dueInDays(1),
    dueIn(-1),
    dueIn(19),
  ];
  assert.deepEqual(queueOf(cards).counts, { new: 20, learning: 2, review: 5 });
  assert.deepEqual(queueOf(cards, {}, { newStudied: 15 }).counts.new, 5);
});

test("new cards use up the limit of reviews, learning cards do not", () => {
  const cards = [
    ...times(10, (position) => newCard(position)),
    ...times(5, () => dueInDays(0)),
    dueInDays(0, "learning"),
    dueIn(-1),
  ];
  const limits = { maximumReviewsPerDay: 8 };
  // The step that lasted until today is chosen first and takes one place.
  assert.deepEqual(queueOf(cards, limits).counts, {
    new: 2,
    learning: 2,
    review: 5,
  });
  assert.deepEqual(
    queueOf(cards, limits, { newStudied: 2, reviewsStudied: 3 }).counts,
    { new: 0, learning: 2, review: 2 },
  );
  assert.equal(
    queueOf(cards, limits, { reviewsStudied: 8 }).next?.kind,
    "learning",
  );
});

test("an extension adds a whole portion, also after the limits", () => {
  const cards = [
    ...times(50, (position) => newCard(position)),
    ...times(50, () => dueInDays(0)),
  ];
  const limits = { newCardsPerDay: 5, maximumReviewsPerDay: 10 };
  const studied = { newStudied: 0, reviewsStudied: 10 };
  assert.equal(queueOf(cards, limits, studied).next, null);
  assert.deepEqual(
    queueOf(cards, limits, { ...studied, extraNew: 5, extraReviews: 10 })
      .counts,
    { new: 0, learning: 0, review: 15 },
  );
});

test("a learning card that is due goes first", () => {
  const due = dueIn(-1);
  const queue = queueOf([dueInDays(-3), newCard(0), dueIn(5), due]);
  assert.equal(queue.next?.card, due);
});

test("learning cards come up to 20 minutes early if nothing else is left", () => {
  const soon = dueIn(20);
  assert.equal(queueOf([soon, newCard(0)]).next?.kind, "new");
  assert.equal(queueOf([soon]).next?.card, soon);

  const waiting = queueOf([dueIn(45)]);
  assert.equal(waiting.next, null);
  assert.equal(waiting.counts.learning, 0);
  assert.deepEqual(
    waiting.nextLearningAt,
    new Date(NOW.getTime() + 25 * MINUTE),
  );
});

test("the same card does not come twice in a row if there is another", () => {
  const justAnswered = dueIn(1, 0);
  const other = dueIn(10, 2);
  assert.equal(queueOf([justAnswered, other]).next?.card, other);
  assert.equal(queueOf([justAnswered]).next?.card, justAnswered);
});

test("new cards come in the order of the set, prompts first", () => {
  const cards = [
    newCard(1, "back"),
    newCard(1),
    newCard(0, "back"),
    newCard(0),
    newCard(2),
  ];
  const shown: string[] = [];
  let left = cards;
  for (let studied = 0; ; studied += 1) {
    const { next } = queueOf(
      left,
      { newCardsPerDay: 4 },
      { newStudied: studied },
    );
    if (!next) break;
    shown.push(`${next.card.position} ${next.card.side}`);
    left = left.filter((card) => card !== next.card);
  }
  assert.deepEqual(shown, ["0 front", "1 front", "0 back", "1 back"]);
});

test("reviews start with the longest overdue", () => {
  const overdue = dueInDays(-5);
  const cards = [...times(5, () => dueInDays(0)), overdue, dueInDays(-1)];
  assert.equal(queueOf(cards).next?.card, overdue);
});

test("mixes two lists evenly and continues where it stopped", () => {
  const first = ["a", "b", "c", "d", "e", "f"];
  const mixed = intersperse(first, ["1", "2"]);
  assert.equal(mixed.length, 8);
  assert.deepEqual(
    mixed.filter((item) => first.includes(item)),
    first,
  );
  for (let shown = 1; shown < mixed.length; shown += 1) {
    const seen = mixed.slice(0, shown);
    const firstSeen = seen.filter((item) => first.includes(item)).length;
    const secondSeen = shown - firstSeen;
    assert.deepEqual(
      intersperse(first.slice(firstSeen), ["1", "2"].slice(secondSeen), {
        first: firstSeen,
        second: secondSeen,
      }),
      mixed.slice(shown),
    );
  }
});
