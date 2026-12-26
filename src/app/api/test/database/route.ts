import { db } from "@/prisma/db";

export async function GET() {
  if (!process.env["DATABASE_URL"]) {
    return Response.json(
      {
        status: "disconnected",
        message: "Brak zmiennej DATABASE_URL. Ustaw ją w pliku .env.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const startedAt = performance.now();

  try {
    const plan = db.raw.sql`
      SELECT
        current_database() AS database_name,
        version() AS server_version
    `
      .returnsRow({
        database_name: "pg/text@1",
        server_version: "pg/text@1",
      })
      .build();

    const [connection] = await db.query(plan);

    if (!connection) {
      throw new Error("The database connection check returned no result.");
    }

    return Response.json(
      {
        status: "connected",
        database: connection.database_name,
        version: connection.server_version,
        checkedAt: new Date().toISOString(),
        latencyMs: Math.round(performance.now() - startedAt),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Database connection check failed.", error);

    return Response.json(
      {
        status: "disconnected",
        message:
          "Nie udało się połączyć z PostgreSQL. Sprawdź, czy kontener Docker działa, a DATABASE_URL wskazuje właściwy host i port.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
