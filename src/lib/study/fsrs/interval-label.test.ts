import assert from "node:assert/strict";
import test from "node:test";
import { answerLabel } from "./interval-label";

test("labels are as short as in Anki", () => {
  const day = 86_400;
  const labels: [number, string][] = [
    [30, "<30s"],
    [60, "<1m"],
    [600, "<10m"],
    [1200, "20m"],
    [5400, "1.5h"],
    [day, "1d"],
    [30 * day, "30d"],
    [36 * day, "1.2mo"],
    [365 * day, "1y"],
    [500 * day, "1.4y"],
  ];
  for (const [seconds, label] of labels) {
    assert.equal(answerLabel(seconds), label);
  }
});
