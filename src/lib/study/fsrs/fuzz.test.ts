import assert from "node:assert/strict";
import test from "node:test";
import {
  leastInterval,
  spreadBounds,
  spreadInterval,
  spreadSeconds,
} from "./fuzz";

const noCards = { cards: new Map<number, number>(), otherSideDays: [] };

test("longer intervals are spread over more days", () => {
  assert.deepEqual(spreadBounds(1, 1, 100), [1, 1]);
  assert.deepEqual(spreadBounds(2, 1, 100), [2, 2]);
  assert.deepEqual(spreadBounds(3, 1, 100), [2, 4]);
  assert.deepEqual(spreadBounds(10, 1, 100), [8, 12]);
  assert.deepEqual(spreadBounds(100, 1, 1000), [93, 107]);
});

test("the spread stays within the limits", () => {
  assert.deepEqual(spreadBounds(10, 10, 100), [10, 12]);
  assert.deepEqual(spreadBounds(10, 1, 10), [8, 10]);
  assert.deepEqual(spreadBounds(50, 1, 10), [8, 10]);
});

test("every day in the range can be chosen", () => {
  for (const interval of [10, 200]) {
    const [lower, upper] = spreadBounds(interval, 1, 1000);
    const days = new Set<number>();
    for (let random = 0; random < 1; random += 0.001) {
      days.add(
        spreadInterval(interval, 1, 1000, { random, due: noCards }),
      );
    }
    assert.equal(Math.min(...days), lower);
    assert.equal(Math.max(...days), upper);
    assert.equal(days.size, upper - lower + 1);
  }
});

test("prefers days without other cards", () => {
  const cards = new Map([8, 9, 11, 12].map((day) => [day, 20]));
  const due = { cards, otherSideDays: [] };
  for (const random of [0.01, 0.5, 0.99]) {
    assert.equal(spreadInterval(10, 1, 100, { random, due }), 10);
  }
});

test("prefers days with fewer cards when all have some", () => {
  const cards = new Map([8, 9, 10, 11, 12].map((day) => [day, 1]));
  const first = (due: Map<number, number>) =>
    spreadInterval(10, 1, 100, {
      random: 0.01,
      due: { cards: due, otherSideDays: [] },
    });
  assert.equal(first(cards), 8);
  assert.equal(first(new Map([...cards, [8, 10]])), 9);
});

test("avoids the day of the other direction", () => {
  const cards = new Map([8, 9, 10, 11, 12].map((day) => [day, 1]));
  const chosen = new Set<number>();
  for (let random = 0; random < 1; random += 0.01) {
    chosen.add(
      spreadInterval(10, 1, 100, {
        random,
        due: { cards, otherSideDays: [10] },
      }),
    );
  }
  assert.equal(chosen.has(10), false);
});

test("an interval does not get shorter without a reason", () => {
  assert.equal(leastInterval(20, 10, 100), 11);
  assert.equal(leastInterval(10, 11, 100), 11);
  assert.equal(leastInterval(10, 50, 100), 0);
});

test("steps are delayed by up to a quarter, at most five minutes", () => {
  assert.equal(spreadSeconds(60, 0), 60);
  assert.equal(spreadSeconds(60, 0.999), 74);
  assert.equal(spreadSeconds(36_000, 0.999), 36_299);
});
