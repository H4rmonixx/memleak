import assert from "node:assert/strict";
import test from "node:test";
import { dueAfter } from "./due";

const CLOCK = { timeZone: "UTC", rolloverHour: 4 };
const NOW = new Date("2027-01-10T20:00:00Z");

test("whole days end at the start of a day", () => {
  assert.deepEqual(dueAfter({ days: 3 }, NOW, CLOCK, 0.9), {
    dueAt: new Date("2027-01-13T04:00:00Z"),
    seconds: 3 * 86_400,
  });
});

test("a step within the day gets a short random delay", () => {
  assert.deepEqual(dueAfter({ seconds: 600 }, NOW, CLOCK, 0), {
    dueAt: new Date("2027-01-10T20:10:00Z"),
    seconds: 600,
  });
  // Up to 25%; the button still shows ten minutes.
  assert.deepEqual(dueAfter({ seconds: 600 }, NOW, CLOCK, 0.999), {
    dueAt: new Date("2027-01-10T20:12:29Z"),
    seconds: 600,
  });
});

test("a step that does not fit in today turns into days", () => {
  const hours = (count: number) =>
    dueAfter({ seconds: count * 3600 }, NOW, CLOCK, 0);
  // The next day starts in 8 hours.
  assert.equal(hours(7).seconds, 7 * 3600);
  assert.deepEqual(hours(8), {
    dueAt: new Date("2027-01-11T04:00:00Z"),
    seconds: 86_400,
  });
  assert.equal(hours(31).seconds, 86_400);
  assert.equal(hours(32).seconds, 2 * 86_400);
});
