"use server";

import { revalidatePath } from "next/cache";
import type { NormalSessionState } from "@/components/study/types";
import { getCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import {
  answerCard,
  NormalSessionError,
  startRound,
  type Answer,
} from "@/lib/study/normal-session-store";

export type NormalSessionResult =
  | { state: NormalSessionState; error: null }
  | { state: null; error: string };

async function changeSession(
  change: (userId: number) => Promise<NormalSessionState>,
): Promise<NormalSessionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { state: null, error: "You are logged out. Log in to continue." };
  }

  try {
    const state = await change(user.id);
    // The dashboard shows the progress of sessions.
    revalidatePath("/dashboard");
    return { state, error: null };
  } catch (error) {
    if (error instanceof NormalSessionError) {
      return { state: null, error: error.message };
    }
    throw error;
  }
}

// Arguments are typed, but the browser can send anything.
function isId(value: unknown): value is number {
  return typeof value === "number" && parseDatabaseId(String(value)) !== null;
}

export async function startRoundAction(
  sessionId: number,
): Promise<NormalSessionResult> {
  if (!isId(sessionId)) {
    return { state: null, error: "Invalid study session." };
  }
  return changeSession((userId) => startRound(userId, sessionId));
}

export async function answerCardAction(
  sessionId: number,
  answer: Answer,
): Promise<NormalSessionResult> {
  if (
    !isId(sessionId) ||
    !isId(answer?.roundId) ||
    !isId(answer.flashcardId) ||
    typeof answer.isCorrect !== "boolean"
  ) {
    return { state: null, error: "Invalid answer." };
  }
  return changeSession((userId) => answerCard(userId, sessionId, answer));
}
