import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { hashPassword } from "../src/lib/auth/password";

export type TestUser = {
  id: number;
  name: string;
  email: string;
  password: string;
};

// The temporary database made by scripts/e2e.mjs.
const pool = new Pool({ connectionString: process.env["DATABASE_URL"], max: 2 });

export async function query<Row extends object>(
  sql: string,
  values: unknown[] = [],
) {
  return (await pool.query<Row>(sql, values)).rows;
}

async function insertId(sql: string, values: unknown[]) {
  const [row] = await query<{ id: number }>(`${sql} returning id`, values);
  return row!.id;
}

/** Until the returned function is called, the app waits for the logged in user. */
export function pauseUserLoading() {
  return startTransaction("lock table login_sessions");
}

/** Runs the statement, but saves it only when the returned function is called. */
export async function startTransaction(sql: string, values: unknown[] = []) {
  const client = await pool.connect();
  await client.query("begin");
  await client.query(sql, values);
  return async () => {
    await client.query("commit");
    client.release();
  };
}

/** Tests run at the same time, so each one has its own users. */
export async function createUser(role = "User"): Promise<TestUser> {
  const suffix = randomBytes(5).toString("hex");
  const user = {
    name: `${role} ${suffix}`,
    email: `${suffix}@e2e.test`,
    password: randomBytes(9).toString("base64url"),
  };
  const id = await insertId(
    "insert into users (email, name, password_hash) values ($1, $2, $3)",
    [user.email, user.name, await hashPassword(user.password)],
  );
  return { id, ...user };
}

export async function makeFriends(first: TestUser, second: TestUser) {
  await query("insert into friendships (user_id, friend_id) values ($1, $2)", [
    Math.min(first.id, second.id),
    Math.max(first.id, second.id),
  ]);
}

export type TestItem = {
  front: string;
  back: string;
  accepted?: string[];
  wrong?: string[];
};

/** An item given as "cat" has the answer "cat answer". */
export async function createStudySet(
  owner: TestUser,
  title: string,
  { isPublic = false, items = [] as (string | TestItem)[] } = {},
) {
  const id = await insertId(
    "insert into study_sets (owner_id, title, is_public) values ($1, $2, $3)",
    [owner.id, title, isPublic],
  );
  for (const [position, item] of items.entries()) {
    const { front, back, accepted = [], wrong = [] } =
      typeof item === "string" ? { front: item, back: `${item} answer` } : item;
    await query(
      `insert into flashcards
         (study_set_id, front, back, accepted_answers, wrong_answers, position)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, front, back, accepted, wrong, position],
    );
  }
  const [row] = await query<{ link_code: string }>(
    "select link_code from study_sets where id = $1",
    [id],
  );
  return { id, title, linkCode: row!.link_code };
}

/** Rows of the FSRS progress of a user, in all sessions. */
export async function countFsrsRows(user: TestUser) {
  const [counts] = await query<{ cards: number; days: number }>(
    `select
       (select count(*)::int from fsrs_cards where study_session_id = any(ids)) as cards,
       (select count(*)::int from fsrs_days where study_session_id = any(ids)) as days
     from (select array(select id from study_sessions where user_id = $1) as ids) s`,
    [user.id],
  );
  return counts!;
}

/** Starts a session and returns its address, without the game at the end. */
export async function createSession(
  user: TestUser,
  studySetId: number,
  mode: "normal" | "spaced_repetition" = "normal",
) {
  const [session] = await query<{ link_code: string }>(
    `insert into study_sessions (study_set_id, user_id, mode)
     values ($1, $2, $3) returning link_code`,
    [studySetId, user.id, mode],
  );
  return `/study/words-${session!.link_code}`;
}

/** "Set 1" is the newest, so it is listed first. */
export async function createStudySets(
  owner: TestUser,
  count: number,
  { isPublic = false } = {},
) {
  await query(
    `insert into study_sets (owner_id, title, is_public, updated_at)
     select $1, 'Set ' || n, $3, now() - n * interval '1 minute'
     from generate_series(1, $2::int) n`,
    [owner.id, count, isPublic],
  );
}
