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

export async function createStudySet(
  owner: TestUser,
  title: string,
  { isPublic = false, items = [] as string[] } = {},
) {
  const id = await insertId(
    "insert into study_sets (owner_id, title, is_public) values ($1, $2, $3)",
    [owner.id, title, isPublic],
  );
  for (const [position, front] of items.entries()) {
    await query(
      "insert into flashcards (study_set_id, front, back, position) values ($1, $2, $3, $4)",
      [id, front, `${front} answer`, position],
    );
  }
  const [row] = await query<{ link_code: string }>(
    "select link_code from study_sets where id = $1",
    [id],
  );
  return { id, title, linkCode: row!.link_code };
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
