import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "./password";

test("verifies a password using the seed-compatible scrypt format", async () => {
  const password = "test-only-password";
  const hash = await hashPassword(password);

  assert.match(hash, /^scrypt\$32768\$8\$1\$/);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword("a-different-password", hash), false);
});

test("rejects malformed password hashes", async () => {
  assert.equal(await verifyPassword("test-only-password", "not-a-hash"), false);
});
