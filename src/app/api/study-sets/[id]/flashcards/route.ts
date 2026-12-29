import type { NextRequest } from "next/server";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { db } from "@/prisma/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const studySetId = parseDatabaseId((await params).id);
  if (studySetId === null || !(await canAccessStudySet(user.id, studySetId))) {
    return Response.json({ error: "Study set not found." }, { status: 404 });
  }

  const flashcards = await db.orm.public.Flashcard
    .where({ studySetId })
    .select("id", "front", "back", "position")
    .include("images", (images) =>
      images.select("id", "side", "width", "height"),
    )
    .orderBy((flashcard) => flashcard.position.asc())
    .all();

  return Response.json(flashcards);
}
