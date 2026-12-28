import assert from "node:assert/strict";
import test from "node:test";
import { parseDatabaseId } from "./parseDatabaseId";

test("parses positive 32-bit database IDs", () => {
  assert.equal(parseDatabaseId("1"), 1);
  assert.equal(parseDatabaseId("2147483647"), 2_147_483_647);
});

test("rejects malformed or out-of-range database IDs", () => {
  for (const value of [null, 1, "", "0", "-1", "1.5", "2147483648"]) {
    assert.equal(parseDatabaseId(value), null);
  }
});
