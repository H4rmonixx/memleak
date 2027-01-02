import assert from "node:assert/strict";
import { test } from "node:test";
import { rememberCheck } from "./remember-check";

test("checks once for many calls and again when the result is old", async () => {
  let time = 0;
  let checks = 0;
  let available = true;
  const isAvailable = rememberCheck(
    async () => {
      checks += 1;
      return available;
    },
    2000,
    () => time,
  );

  const results = await Promise.all([isAvailable(), isAvailable()]);
  assert.deepEqual(results, [true, true]);
  assert.equal(checks, 1);

  available = false;
  time = 1999;
  // Not even a promise: nothing to wait for.
  assert.equal(isAvailable(), true);
  assert.equal(checks, 1);

  time = 2000;
  assert.equal(await isAvailable(), false);
  assert.equal(checks, 2);

  available = true;
  time = 4000;
  assert.equal(await isAvailable(), true);
});

test("a failed check means unavailable and does not block the next one", async () => {
  let fails = true;
  const isAvailable = rememberCheck(async () => {
    if (fails) {
      throw new Error("Connection refused");
    }
    return true;
  }, 0);

  assert.equal(await isAvailable(), false);
  fails = false;
  assert.equal(await isAvailable(), true);
});
