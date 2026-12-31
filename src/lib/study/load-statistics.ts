import "server-only";

import type { StudySetStatistics } from "@/components/dashboard/types";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { findHardItems, summarizeGames } from "@/lib/study/statistics";
import { db } from "@/prisma/db";

/** The user's own answers in all their sessions with the set. */
export async function loadStatistics(
  userId: number,
  studySetId: number,
): Promise<StudySetStatistics | null> {
  if (!(await canAccessStudySet(userId, studySetId))) {
    return null;
  }

  const counts = await db.orm.public.StudyAttempt
    .where((attempt) =>
      attempt.studySession.some((session) => session.userId.eq(userId)),
    )
    .where((attempt) =>
      attempt.flashcard.some((flashcard) => flashcard.studySetId.eq(studySetId)),
    )
    .groupBy("flashcardId", "game", "isCorrect")
    .aggregate((aggregate) => ({ count: aggregate.count() }));

  const hardItems = findHardItems(counts);
  const flashcards = await db.orm.public.Flashcard
    .where((flashcard) =>
      flashcard.id.in(hardItems.map(({ flashcardId }) => flashcardId)),
    )
    .select("id", "front", "back")
    .all();
  const texts = new Map(flashcards.map((flashcard) => [flashcard.id, flashcard]));

  return {
    games: summarizeGames(counts),
    hardItems: hardItems.flatMap(({ flashcardId, answers, wrong }) => {
      const flashcard = texts.get(flashcardId);
      return flashcard ? [{ ...flashcard, answers, wrong }] : [];
    }),
  };
}
