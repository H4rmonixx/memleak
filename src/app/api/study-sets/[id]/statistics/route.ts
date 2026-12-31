import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { loadStatistics } from "@/lib/study/load-statistics";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const studySetId = parseDatabaseId((await params).id);
  const statistics =
    studySetId === null ? null : await loadStatistics(user.id, studySetId);
  if (!statistics) {
    return Response.json({ error: "Study set not found." }, { status: 404 });
  }

  return Response.json(statistics);
}
