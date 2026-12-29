import { createHash } from "node:crypto";

const WINDOW_SECONDS = 15 * 60;

// Checked in order, stopping at the first exhausted limit. One address can add
// only MAX_PER_ADDRESS_AND_EMAIL attempts to an account's counter per window,
// so a single stranger cannot lock somebody else out. The account limit only
// stops guessing spread over many addresses.
const MAX_PER_ADDRESS_AND_EMAIL = 5;
const MAX_PER_ADDRESS = 50;
const MAX_PER_EMAIL = 100;

export type LoginAttemptStore = {
  /** Atomically adds an attempt and returns the count in the current window. */
  increment(keyHash: string, windowSeconds: number): Promise<number>;
  clear(keyHashes: string[]): Promise<void>;
};

function hashKey(...parts: string[]) {
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

function pairKey(address: string, email: string) {
  return hashKey("address-email", address, email);
}

function emailKey(email: string) {
  return hashKey("email", email);
}

/**
 * The address added by the closest proxy, or by Next.js itself when there is no
 * proxy. Entries further to the left are supplied by the client.
 */
export function clientAddress(forwardedFor: string | null) {
  return forwardedFor?.split(",").at(-1)?.trim() || "unknown";
}

/**
 * Registers a login attempt before the password is checked, so that parallel
 * requests cannot get past the limit. Returns false when it is exceeded.
 */
export async function registerLoginAttempt(
  store: LoginAttemptStore,
  address: string,
  email: string,
) {
  const limits = [
    [pairKey(address, email), MAX_PER_ADDRESS_AND_EMAIL],
    [hashKey("address", address), MAX_PER_ADDRESS],
    [emailKey(email), MAX_PER_EMAIL],
  ] as const;

  for (const [key, maximum] of limits) {
    if ((await store.increment(key, WINDOW_SECONDS)) > maximum) {
      return false;
    }
  }

  return true;
}

export async function clearLoginAttempts(
  store: LoginAttemptStore,
  address: string,
  email: string,
) {
  await store.clear([pairKey(address, email), emailKey(email)]);
}
