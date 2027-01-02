import { Client } from "pg";
import { rememberCheck } from "@/lib/database/remember-check";

// One small query every two seconds at most, however many pages are opened.
const MAX_AGE_MS = 2000;
const TIMEOUT_MS = 2000;

/**
 * Uses its own connection: a starting database already accepts connections
 * but not queries, and the app's pool can be busy.
 */
async function checkDatabase() {
  const client = new Client({
    connectionString: process.env["DATABASE_URL"],
    connectionTimeoutMillis: TIMEOUT_MS,
    query_timeout: TIMEOUT_MS,
  });
  // Without a listener, a connection lost later would stop the server.
  client.on("error", () => {});

  try {
    await client.connect();
    await client.query("select 1");
    return true;
  } catch (error) {
    console.error(
      `The database is unavailable: ${(error as NodeJS.ErrnoException).code ?? (error as Error).message}`,
    );
    return false;
  } finally {
    void client.end().catch(() => {});
  }
}

export const isDatabaseAvailable = rememberCheck(checkDatabase, MAX_AGE_MS);
