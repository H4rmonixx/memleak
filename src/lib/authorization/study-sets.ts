import "server-only";

import { db } from "@/prisma/db";

export function ownedStudySetQuery(userId: number, studySetId: number) {
  return db.orm.public.StudySet.where({
    id: studySetId,
    ownerId: userId,
  });
}

export async function canAccessStudySet(userId: number, studySetId: number) {
  const ownedSet = await ownedStudySetQuery(userId, studySetId)
    .select("id")
    .first();
  if (ownedSet) {
    return true;
  }

  const sharedSet = await db.orm.public.StudySetShare
    .where({ userId, studySetId })
    .select("studySetId")
    .first();

  return sharedSet !== null;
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
