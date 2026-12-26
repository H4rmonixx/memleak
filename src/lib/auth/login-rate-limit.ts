import { createHash } from "node:crypto";

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_IDENTIFIERS = 10_000;

type FailureRecord = {
  count: number;
  expiresAt: number;
};

const globalState = globalThis as typeof globalThis & {
  __memleakLoginFailures?: Map<string, FailureRecord>;
};
const failures = (globalState.__memleakLoginFailures ??= new Map());

function hashIdentifier(identifier: string) {
  return createHash("sha256").update(identifier).digest("hex");
}

function removeExpiredRecords(now: number) {
  for (const [key, record] of failures) {
    if (record.expiresAt <= now) {
      failures.delete(key);
    }
  }
}

export function isLoginRateLimited(identifier: string) {
  const now = Date.now();
  removeExpiredRecords(now);

  return (failures.get(hashIdentifier(identifier))?.count ?? 0) >=
    MAX_FAILED_ATTEMPTS;
}

export function recordFailedLogin(identifier: string) {
  const now = Date.now();
  removeExpiredRecords(now);

  const key = hashIdentifier(identifier);
  const record = failures.get(key);

  failures.set(key, {
    count: record ? record.count + 1 : 1,
    expiresAt: record?.expiresAt ?? now + WINDOW_MS,
  });

  while (failures.size > MAX_TRACKED_IDENTIFIERS) {
    const oldestKey = failures.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    failures.delete(oldestKey);
  }
}

export function clearLoginFailures(identifier: string) {
  failures.delete(hashIdentifier(identifier));
}
