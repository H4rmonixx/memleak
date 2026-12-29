import "server-only";

import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";

export function ownedStudySetQuery(userId: number, studySetId: number) {
  return db.orm.public.StudySet.where({
    id: studySetId,
    ownerId: userId,
  });
}

/** Owners, users the set is shared with and, for public sets, everyone. */
export async function canAccessStudySet(userId: number, studySetId: number) {
  const studySet = await db.orm.public.StudySet
    .where({ id: studySetId })
    .where((set) =>
      or(
        set.ownerId.eq(userId),
        set.isPublic.eq(true),
        set.shares.some((share) => share.userId.eq(userId)),
      ),
    )
    .select("id")
    .first();

  return studySet !== null;
}

export async function findOwnedFlashcard(
  userId: number,
  studySetId: number,
  flashcardId: number,
) {
  const studySet = await ownedStudySetQuery(userId, studySetId)
    .select("id")
    .first();
  if (!studySet) {
    return null;
  }

  return db.orm.public.Flashcard
    .where({ id: flashcardId, studySetId })
    .select("id")
    .first();
}
