import assert from "node:assert/strict";
import test from "node:test";
import {
  isLearned,
  nextCredit,
  REQUIRED_CREDIT,
  shuffle,
} from "./normal-session";

test("a known item gains credit and an unknown one loses it", () => {
  assert.equal(nextCredit(1, true), 2);
  assert.equal(nextCredit(2, false), 1);
});

test("credit stays between zero and the required credit", () => {
  assert.equal(nextCredit(0, false), 0);
  assert.equal(nextCredit(REQUIRED_CREDIT, true), REQUIRED_CREDIT);
});

test("an item is learned at the required credit", () => {
  assert.equal(isLearned(REQUIRED_CREDIT - 1), false);
  assert.equal(isLearned(REQUIRED_CREDIT), true);
});

test("shuffling keeps all items and the original list", () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(items, () => 0), [2, 3, 4, 5, 1]);
  assert.deepEqual(shuffle(items).sort(), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5]);
});
