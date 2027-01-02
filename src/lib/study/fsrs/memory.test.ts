import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_PARAMETERS,
  intervalFor,
  nextMemory,
  retrievability,
  savedMemory,
  type Memory,
  type Rating,
} from "./memory";

function assertClose(actual: number, expected: number, tolerance = 1e-4) {
  assert.ok(
    Math.abs(actual - expected) <= Math.abs(expected) * tolerance,
    `${actual} is not close to ${expected}`,
  );
}

// Parameters, answers and results from the tests of the fsrs 6.6.2 library.
const FSRS_5_PARAMETERS = [
  0.6845422, 1.6790825, 4.7349424, 10.042885, 7.4410233, 0.64219797, 1.071918,
  0.0025195254, 1.432437, 0.1544, 0.8692766, 2.0696752, 0.0953, 0.2975,
  2.4691248, 0.19542035, 3.201072, 0.18046261, 0.121442534, 0, 0.5,
];

function memoryAfter(reviews: [Rating, number][]) {
  return reviews.reduce<Memory | null>(
    (memory, [rating, elapsedDays]) =>
      nextMemory(memory, rating, elapsedDays, FSRS_5_PARAMETERS),
    null,
  )!;
}

test("gives the same memory as the fsrs library", () => {
  const before = memoryAfter([
    ["again", 0],
    ["good", 1],
    ["good", 3],
    ["good", 8],
  ]);
  const expected: [Rating, number, number][] = [
    ["again", 2.9691455, 8.000659],
    ["hard", 17.091452, 7.6913934],
    ["good", 31.722992, 7.382128],
  ];
  for (const [rating, stability, difficulty] of expected) {
    const memory = nextMemory(before, rating, 21, FSRS_5_PARAMETERS);
    assertClose(memory.stability, stability);
    assertClose(memory.difficulty, difficulty);
  }
});

test("gives the same intervals as the fsrs library", () => {
  const intervals = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(
    (retention) => Math.max(Math.round(intervalFor(1, retention)), 1),
  );
  const expected = [3116766, 34793, 2508, 387, 90, 27, 9, 3, 1, 1];
  for (const [index, interval] of intervals.entries()) {
    assertClose(interval, expected[index]!, 1e-5);
  }
});

test("stability is the time after which the chance of recall is 90%", () => {
  for (const stability of [0.5, 2.3065, 100]) {
    assertClose(retrievability(stability, stability), 0.9, 1e-9);
    assertClose(intervalFor(stability, 0.9), stability, 1e-9);
  }
  assert.equal(retrievability(0, 5), 1);
});

test("starts with the stability of the first rating", () => {
  const ratings: Rating[] = ["again", "hard", "good", "easy"];
  for (const [index, rating] of ratings.entries()) {
    assert.equal(
      nextMemory(null, rating, 0).stability,
      DEFAULT_PARAMETERS[index],
    );
  }
  assertClose(nextMemory(null, "good", 0).difficulty, 2.11810398, 1e-6);
});

test("keeps the values within their limits", () => {
  let hardest: Memory = { stability: 1, difficulty: 9.9 };
  let easiest: Memory = { stability: 30000, difficulty: 1.2 };
  for (let review = 0; review < 30; review += 1) {
    hardest = nextMemory(hardest, "again", 30);
    easiest = nextMemory(easiest, "easy", 30000);
  }
  assert.ok(hardest.stability >= 0.001 && hardest.difficulty <= 10);
  assert.equal(easiest.stability, 36500);
  assert.equal(easiest.difficulty, 1);
});

test("rounds the saved values like Anki", () => {
  assert.deepEqual(
    savedMemory({ stability: 2.30654321, difficulty: 2.118103 }),
    { stability: 2.3065, difficulty: 2.118 },
  );
});
