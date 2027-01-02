import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { loadSessionCounts } from "@/lib/study/fsrs-session-store";

/** What is left for today in an FSRS session. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const sessionId = parseDatabaseId((await params).id);
  const counts =
    sessionId === null ? null : await loadSessionCounts(user.id, sessionId);
  if (!counts) {
    return Response.json({ error: "Session not found." }, { status: 404 });
  }

  return Response.json(counts);
}
