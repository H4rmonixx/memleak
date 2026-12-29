import assert from "node:assert/strict";
import test from "node:test";
import {
  clearLoginAttempts,
  clientAddress,
  registerLoginAttempt,
  type LoginAttemptStore,
} from "./login-rate-limit";

function createMemoryStore(): LoginAttemptStore {
  const counts = new Map<string, number>();

  return {
    async increment(key) {
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return count;
    },
    async clear(keys) {
      keys.forEach((key) => counts.delete(key));
    },
  };
}

async function attempt(
  store: LoginAttemptStore,
  address: string,
  email: string,
  times: number,
) {
  let allowed = 0;
  for (let index = 0; index < times; index += 1) {
    if (await registerLoginAttempt(store, address, email)) {
      allowed += 1;
    }
  }
  return allowed;
}

test("limits an address and email pair and clears it after success", async () => {
  const store = createMemoryStore();

  assert.equal(await attempt(store, "10.0.0.1", "a@example.com", 8), 5);
  await clearLoginAttempts(store, "10.0.0.1", "a@example.com");
  assert.equal(await registerLoginAttempt(store, "10.0.0.1", "a@example.com"), true);
});

test("one address cannot lock an account for other addresses", async () => {
  const store = createMemoryStore();

  await attempt(store, "10.0.0.1", "a@example.com", 1000);
  assert.equal(await registerLoginAttempt(store, "10.0.0.2", "a@example.com"), true);
});

test("limits one address trying many emails", async () => {
  const store = createMemoryStore();
  let allowed = 0;

  for (let index = 0; index < 60; index += 1) {
    allowed += await attempt(store, "10.0.0.1", `user${index}@example.com`, 1);
  }
  assert.equal(allowed, 50);
});

test("limits guessing one account from many addresses", async () => {
  const store = createMemoryStore();
  let allowed = 0;

  for (let index = 0; index < 120; index += 1) {
    allowed += await attempt(store, `10.0.0.${index}`, "a@example.com", 1);
  }
  assert.equal(allowed, 100);
});

test("uses the address added by the closest proxy", () => {
  assert.equal(clientAddress("1.1.1.1, 2.2.2.2"), "2.2.2.2");
  assert.equal(clientAddress("::1"), "::1");
  assert.equal(clientAddress(null), "unknown");
});
