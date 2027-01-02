"use server";

import { revalidatePath } from "next/cache";
import type {
  AnswerFeedback,
  FsrsSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { RATINGS, type Rating } from "@/lib/study/fsrs/memory";
import {
  checkFsrsAnswer,
  extendToday,
  loadActiveFsrsSession,
  rateCard,
  undoRating,
  type CardRef,
} from "@/lib/study/fsrs-session-store";
import { isDirection, isGame, type Play } from "@/lib/study/games";
import { SessionClosedError } from "@/lib/study/normal-session-store";
import { MAX_FLASHCARD_SIDE_LENGTH } from "@/lib/study/study-set-validation";

type Changed = {
  /** Null while the question stays, with its feedback. */
  state: FsrsSessionState | null;
  feedback?: AnswerFeedback | null;
  becameLeech?: boolean;
};

export type FsrsSessionResult =
  | (Changed & { error: null; closed?: never })
  | { error: string; closed?: never }
  | { error: null; closed: SessionClosedReason };

async function changeSession(
  change: (userId: number) => Promise<Changed>,
  { isSaved = true } = {},
): Promise<FsrsSessionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "You are logged out. Log in to continue." };
  }

  try {
    const result = await change(user.id);
    if (isSaved) {
      // An opened session kept by the browser must not show an old card.
      revalidatePath("/dashboard");
    }
    return { ...result, error: null };
  } catch (error) {
    if (error instanceof SessionClosedError) {
      return { error: null, closed: error.reason };
    }
    throw error;
  }
}

// Arguments are typed, but the browser can send anything.
function isId(value: unknown): value is number {
  return typeof value === "number" && parseDatabaseId(String(value)) !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isPlay(value: Play): value is Play {
  return isGame(value?.game) && isDirection(value.direction);
}

function isCardRef(value: CardRef): value is CardRef {
  return (
    isId(value?.flashcardId) &&
    (value.side === "front" || value.side === "back") &&
    isCount(value.repetitions)
  );
}

/** Checks a chosen or typed answer; the user rates it afterwards. */
export async function checkFsrsAnswerAction(
  sessionId: number,
  play: Play,
  card: CardRef,
  answer: string | null,
): Promise<FsrsSessionResult> {
  if (
    !isId(sessionId) ||
    !isPlay(play) ||
    play.game === "flashcards" ||
    !isCardRef(card) ||
    (answer !== null &&
      (typeof answer !== "string" || answer.length > MAX_FLASHCARD_SIDE_LENGTH))
  ) {
    return { error: "Invalid answer." };
  }
  const { game, direction } = play;
  return changeSession(
    (userId) =>
      checkFsrsAnswer(userId, sessionId, { game, direction }, card, answer),
    { isSaved: false },
  );
}

export async function rateCardAction(
  sessionId: number,
  play: Play,
  card: CardRef,
  rating: Rating,
  responseTimeMs: number,
): Promise<FsrsSessionResult> {
  if (
    !isId(sessionId) ||
    !isPlay(play) ||
    !isCardRef(card) ||
    !RATINGS.includes(rating) ||
    !isCount(responseTimeMs)
  ) {
    return { error: "Invalid answer." };
  }
  return changeSession((userId) =>
    rateCard(userId, sessionId, play, card, rating, responseTimeMs),
  );
}

export async function undoRatingAction(
  sessionId: number,
  play: Play,
  attemptId: number,
): Promise<FsrsSessionResult> {
  if (!isId(sessionId) || !isPlay(play) || !isId(attemptId)) {
    return { error: "Invalid study session." };
  }
  return changeSession(async (userId) => ({
    state: await undoRating(userId, sessionId, play, attemptId),
  }));
}

export async function extendTodayAction(
  sessionId: number,
  play: Play,
): Promise<FsrsSessionResult> {
  if (!isId(sessionId) || !isPlay(play)) {
    return { error: "Invalid study session." };
  }
  return changeSession(async (userId) => ({
    state: await extendToday(userId, sessionId, play),
  }));
}

/** The next card, e.g. once a waiting one can be shown. */
export async function refreshFsrsSessionAction(
  sessionId: number,
  play: Play,
): Promise<FsrsSessionResult> {
  if (!isId(sessionId) || !isPlay(play)) {
    return { error: "Invalid study session." };
  }
  return changeSession(
    async (userId) => ({
      state: await loadActiveFsrsSession(userId, sessionId, play),
    }),
    { isSaved: false },
  );
}
