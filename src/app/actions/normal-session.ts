"use server";

import { revalidatePath } from "next/cache";
import type {
  AnswerFeedback,
  NormalSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { isDirection, isGame, type Play } from "@/lib/study/games";
import {
  answerCard,
  answerQuestion,
  SessionClosedError,
  startRound,
  type Answer,
  type QuizAnswer,
} from "@/lib/study/normal-session-store";
import { MAX_FLASHCARD_SIDE_LENGTH } from "@/lib/study/study-set-validation";

export type NormalSessionResult =
  | {
      state: NormalSessionState;
      /** Set after an answer in a quiz; the state is then the next question. */
      feedback?: AnswerFeedback | null;
      error: null;
    }
  | { state: null; error: string }
  | { state: null; error: null; closed: SessionClosedReason };

async function changeSession(
  change: (
    userId: number,
  ) => Promise<{ state: NormalSessionState; feedback?: AnswerFeedback | null }>,
): Promise<NormalSessionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { state: null, error: "You are logged out. Log in to continue." };
  }

  try {
    const result = await change(user.id);
    // The dashboard shows the progress of sessions.
    revalidatePath("/dashboard");
    return { ...result, error: null };
  } catch (error) {
    if (error instanceof SessionClosedError) {
      return { state: null, error: null, closed: error.reason };
    }
    throw error;
  }
}

// Arguments are typed, but the browser can send anything.
function isId(value: unknown): value is number {
  return typeof value === "number" && parseDatabaseId(String(value)) !== null;
}

function isPlay(value: Play): value is Play {
  return isGame(value?.game) && isDirection(value.direction);
}

export async function startRoundAction(
  sessionId: number,
  play: Play,
): Promise<NormalSessionResult> {
  if (!isId(sessionId) || !isPlay(play)) {
    return { state: null, error: "Invalid study session." };
  }
  return changeSession(async (userId) => ({
    state: await startRound(userId, sessionId, play),
  }));
}

/** Saves what the user said about their own answer. */
export async function answerCardAction(
  sessionId: number,
  play: Play,
  answer: Answer,
): Promise<NormalSessionResult> {
  if (
    !isId(sessionId) ||
    !isPlay(play) ||
    !isId(answer?.roundId) ||
    !isId(answer.flashcardId) ||
    typeof answer.isCorrect !== "boolean"
  ) {
    return { state: null, error: "Invalid answer." };
  }
  return changeSession(async (userId) => ({
    state: await answerCard(userId, sessionId, play, answer),
  }));
}

/** Checks a chosen or typed answer. */
export async function answerQuestionAction(
  sessionId: number,
  play: Play,
  quizAnswer: QuizAnswer,
): Promise<NormalSessionResult> {
  if (
    !isId(sessionId) ||
    !isPlay(play) ||
    play.game === "flashcards" ||
    !isId(quizAnswer?.roundId) ||
    !isId(quizAnswer.flashcardId) ||
    (quizAnswer.answer !== null &&
      (typeof quizAnswer.answer !== "string" ||
        quizAnswer.answer.length > MAX_FLASHCARD_SIDE_LENGTH))
  ) {
    return { state: null, error: "Invalid answer." };
  }
  const { game, direction } = play;
  return changeSession((userId) =>
    answerQuestion(userId, sessionId, { game, direction }, quizAnswer),
  );
}
