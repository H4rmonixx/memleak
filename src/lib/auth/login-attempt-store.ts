import "server-only";

import type { LoginAttemptStore } from "@/lib/auth/login-rate-limit";
import { db } from "@/prisma/db";

export const loginAttemptStore: LoginAttemptStore = {
  async increment(keyHash, windowSeconds) {
    await db.orm.public.LoginAttemptCounter
      .where((counter) => counter.expiresAt.lte(new Date()))
      .deleteAll();

    // Raw SQL, because the ORM's upsert cannot increment a column.
    const [counter] = await db.query(
      db.raw.sql`
        INSERT INTO public.login_attempt_counters AS counter
          (key_hash, attempts, expires_at)
        VALUES
          (${keyHash}, 1, now() + make_interval(secs => ${windowSeconds}))
        ON CONFLICT (key_hash) DO UPDATE SET
          attempts = CASE
            WHEN counter.expires_at <= now() THEN 1
            ELSE counter.attempts + 1
          END,
          expires_at = CASE
            WHEN counter.expires_at <= now() THEN excluded.expires_at
            ELSE counter.expires_at
          END
        RETURNING attempts
      `
        .returnsRow({ attempts: "pg/int4@1" })
        .build(),
    );

    if (!counter) {
      throw new Error("The login attempt was not recorded.");
    }
    return counter.attempts;
  },

  async clear(keyHashes) {
    await db.orm.public.LoginAttemptCounter
      .where((counter) => counter.keyHash.in(keyHashes))
      .deleteAll();
  },
};
