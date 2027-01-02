import assert from "node:assert/strict";
import test from "node:test";
import { dayNumber, dayStart, isTimeZone } from "./day";

const WARSAW = { timeZone: "Europe/Warsaw", rolloverHour: 4 };

test("a day lasts until the set hour of the next morning", () => {
  const evening = dayNumber(new Date("2027-01-10T20:00:00Z"), WARSAW);
  // 3:59 and 4:00 in Warsaw.
  assert.equal(dayNumber(new Date("2027-01-11T02:59:59Z"), WARSAW), evening);
  assert.equal(
    dayNumber(new Date("2027-01-11T03:00:00Z"), WARSAW),
    evening + 1,
  );
  assert.equal(
    dayStart(evening + 1, WARSAW).toISOString(),
    "2027-01-11T03:00:00.000Z",
  );
});

test("a day starts at the same local hour when the clocks change", () => {
  const starts = (noon: string) =>
    dayStart(dayNumber(new Date(noon), WARSAW), WARSAW).toISOString();
  // To summer time on March 28th and back on October 31st.
  assert.equal(starts("2027-03-27T12:00:00Z"), "2027-03-27T03:00:00.000Z");
  assert.equal(starts("2027-03-28T12:00:00Z"), "2027-03-28T02:00:00.000Z");
  assert.equal(starts("2027-10-30T12:00:00Z"), "2027-10-30T02:00:00.000Z");
  assert.equal(starts("2027-10-31T12:00:00Z"), "2027-10-31T03:00:00.000Z");
});

test("every start belongs to its own day, in any zone and at any hour", () => {
  for (const timeZone of [
    "UTC",
    "Europe/Warsaw",
    "America/New_York",
    "Asia/Kathmandu",
    "Pacific/Kiritimati",
    "Australia/Lord_Howe",
    "America/Santiago",
  ]) {
    for (const rolloverHour of [0, 1, 2, 3, 4, 23]) {
      const clock = { timeZone, rolloverHour };
      const first = dayNumber(new Date("2027-01-01T12:00:00Z"), clock);
      for (let day = first; day < first + 366; day += 1) {
        const start = dayStart(day, clock);
        const label = `${timeZone} ${rolloverHour} ${start.toISOString()}`;
        assert.equal(dayNumber(start, clock), day, label);
        assert.ok(
          dayNumber(new Date(start.getTime() - 1000), clock) < day,
          label,
        );
      }
    }
  }
});

test("recognizes time zones", () => {
  assert.ok(isTimeZone("Europe/Warsaw"));
  for (const value of ["", "Mars/Base", null, undefined, 4]) {
    assert.equal(isTimeZone(value), false);
  }
});
