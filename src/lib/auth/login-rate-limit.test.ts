import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  clearLoginFailures,
  isLoginRateLimited,
  recordFailedLogin,
} from "./login-rate-limit";

test("limits repeated failures for an identifier and clears after success", () => {
  const identifier = `rate-limit-test-${randomUUID()}`;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    recordFailedLogin(identifier);
  }

  assert.equal(isLoginRateLimited(identifier), true);
  clearLoginFailures(identifier);
  assert.equal(isLoginRateLimited(identifier), false);
});
