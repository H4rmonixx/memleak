import "server-only";

import type {
  AnswerFeedback,
  NormalSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import {
  questionSide,
  type Direction,
  type Game,
  type Play,
} from "@/lib/study/games";
import {
  isLearned,
  nextCredit,
  REQUIRED_CREDIT,
  shuffle,
} from "@/lib/study/normal-session";
import {
  canAnswer,
  checkAnswer,
  loadQuestionItem,
  toQuestion,
} from "@/lib/study/study-question";
import { db } from "@/prisma/db";

type Client = Pick<typeof db, "orm">;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type ActiveSession = { id: number; studySetId: number };

/** The session cannot be continued; the reason can be shown to the user. */
export class SessionClosedError extends Error {
  constructor(readonly reason: SessionClosedReason) {
    super(`Study session closed: ${reason}`);
  }
}

async function countCards(client: Client, session: ActiveSession) {
  const [total, learned] = await Promise.all([
    client.orm.public.Flashcard
      .where({ studySetId: session.studySetId })
      .aggregate((aggregate) => ({ count: aggregate.count() })),
    client.orm.public.NormalSessionCard
      .where({ studySessionId: session.id })
      .where((card) => card.credit.gte(REQUIRED_CREDIT))
      .aggregate((aggregate) => ({ count: aggregate.count() })),
  ]);
  return { totalCount: total.count, learnedCount: learned.count };
}

/** The latest round and its queue: cards not answered yet, in order. */
async function findLastRound(client: Client, sessionId: number) {
  const round = await client.orm.public.NormalRound
    .where({ studySessionId: sessionId })
    .select("id", "number", "endedAt")
    .orderBy((round) => round.number.desc())
    .first();
  if (!round) {
    return null;
  }

  const cards = await client.orm.public.NormalRoundCard
    .where({ roundId: round.id })
    .select("flashcardId", "position", "firstAnswerCorrect")
    .orderBy((card) => card.position.asc())
    .all();
  return {
    ...round,
    cards,
    queue: round.endedAt
      ? []
      : cards.filter((card) => card.firstAnswerCorrect === null),
  };
}

async function findCredit(
  client: Client,
  studySessionId: number,
  flashcardId: number,
) {
  const card = await client.orm.public.NormalSessionCard
    .where({ studySessionId, flashcardId })
    .select("credit")
    .first();
  return card?.credit ?? 0;
}

/** The item to ask about in a round. */
function loadItem(
  { studySetId }: ActiveSession,
  { game, direction }: Play,
  roundId: number,
  flashcardId: number,
) {
  return loadQuestionItem({
    studySetId,
    flashcardId,
    game,
    side: questionSide(direction, roundId, flashcardId),
    choicesSeed: `choices-${roundId}-${flashcardId}`,
  });
}

export async function loadNormalSession(
  session: ActiveSession & { endedAt: Date | null },
  play: Play,
): Promise<NormalSessionState> {
  const [counts, round] = await Promise.all([
    countCards(db, session),
    findLastRound(db, session.id),
  ]);
  const state = {
    ...counts,
    round: round && {
      id: round.id,
      number: round.number,
      answeredCount: round.cards.filter(
        (card) => card.firstAnswerCorrect !== null,
      ).length,
      knownCount: round.cards.filter((card) => card.firstAnswerCorrect).length,
      totalCount: round.cards.length,
    },
    current: null,
  };

  if (session.endedAt) {
    return { ...state, status: "completed" };
  }
  if (counts.totalCount === 0) {
    return { ...state, status: "empty" };
  }

  const next = round?.queue[0];
  if (!round || !next) {
    return { ...state, status: "ready" };
  }

  const [item, credit] = await Promise.all([
    loadItem(session, play, round.id, next.flashcardId),
    findCredit(db, session.id, next.flashcardId),
  ]);
  // Null only when the item was deleted a moment ago; starting a round again
  // continues with the rest.
  return item
    ? {
        ...state,
        status: "round",
        current: { ...toQuestion(item, play.game), credit },
      }
    : { ...state, status: "ready" };
}

/** Finds a session its user can still see. */
async function findSession(userId: number, sessionId: number) {
  const session = await db.orm.public.StudySession
    .where({ id: sessionId, userId, mode: "normal" })
    .select("id", "studySetId", "endedAt", "cancelledAt")
    .first();
  if (!session || !(await canAccessStudySet(userId, session.studySetId))) {
    throw new SessionClosedError("unavailable");
  }
  if (session.cancelledAt) {
    throw new SessionClosedError("canceled");
  }
  return session;
}

/**
 * Runs a change of an active normal session, one at a time for each session,
 * and returns the session's new state. Items passed to the change cannot be
 * deleted until it is saved: all items of the set, or only the given one.
 */
async function changeSession(
  userId: number,
  sessionId: number,
  play: Play,
  change: (
    tx: Transaction,
    session: ActiveSession,
    flashcardIds: number[],
  ) => Promise<void>,
  flashcardId?: number,
) {
  const { studySetId } = await findSession(userId, sessionId);

  await db.transaction(async (tx) => {
    // Before the session: deleting a set locks them in the same order.
    const flashcards = await tx.orm.public.Flashcard
      .where({
        studySetId,
        ...(flashcardId !== undefined && { id: flashcardId }),
      })
      .select("id")
      .orderBy((flashcard) => flashcard.id.asc())
      .forKeyShare()
      .all();
    const session = await tx.orm.public.StudySession
      .where({ id: sessionId, userId })
      .select("id", "studySetId", "endedAt", "cancelledAt")
      .forNoKeyUpdate()
      .first();
    if (!session) {
      throw new SessionClosedError("unavailable");
    }
    if (session.cancelledAt) {
      throw new SessionClosedError("canceled");
    }
    // Completed in the meantime, e.g. in another tab: just show it.
    if (!session.endedAt) {
      await change(
        tx,
        session,
        flashcards.map(({ id }) => id),
      );
    }
  });

  const session = await db.orm.public.StudySession
    .where({ id: sessionId, userId })
    .select("id", "studySetId", "endedAt")
    .first();
  if (!session) {
    throw new SessionClosedError("unavailable");
  }
  return loadNormalSession(session, play);
}

function endSession(tx: Transaction, sessionId: number) {
  return tx.orm.public.StudySession
    .where({ id: sessionId })
    .updateFirst({ endedAt: new Date() });
}

/** Starts the next round, or keeps the one in progress. */
export function startRound(userId: number, sessionId: number, play: Play) {
  return changeSession(userId, sessionId, play, async (tx, session, flashcardIds) => {
    const lastRound = await findLastRound(tx, session.id);
    if (lastRound && lastRound.queue.length > 0) {
      return;
    }
    if (lastRound && !lastRound.endedAt) {
      // Its remaining items were deleted from the set.
      await tx.orm.public.NormalRound
        .where({ id: lastRound.id })
        .updateFirst({ endedAt: new Date() });
    }

    if (flashcardIds.length === 0) {
      return;
    }

    const credits = await tx.orm.public.NormalSessionCard
      .where({ studySessionId: session.id })
      .select("flashcardId", "credit")
      .all();
    const learnedIds = new Set(
      credits
        .filter(({ credit }) => isLearned(credit))
        .map(({ flashcardId }) => flashcardId),
    );
    const toPractice = flashcardIds.filter((id) => !learnedIds.has(id));
    if (toPractice.length === 0) {
      await endSession(tx, session.id);
      return;
    }

    const round = await tx.orm.public.NormalRound.create({
      studySessionId: session.id,
      number: (lastRound?.number ?? 0) + 1,
    });
    await tx.orm.public.NormalRoundCard.createAll(
      shuffle(toPractice).map((flashcardId, position) => ({
        roundId: round.id,
        flashcardId,
        position,
      })),
    );
  });
}

export type Answer = {
  roundId: number;
  flashcardId: number;
  isCorrect: boolean;
};

/**
 * Saves an answer to the current item. An answer to any other item, e.g. from
 * a double click, another tab or to a deleted item, changes nothing.
 */
export function answerCard(
  userId: number,
  sessionId: number,
  play: Play,
  answer: Answer,
) {
  const { roundId, flashcardId, isCorrect } = answer;

  async function saveAnswer(tx: Transaction, session: ActiveSession) {
    const round = await findLastRound(tx, session.id);
    if (
      round?.id !== roundId ||
      round.queue[0]?.flashcardId !== flashcardId
    ) {
      return;
    }

    const oldCredit = await findCredit(tx, session.id, flashcardId);
    const credit = nextCredit(oldCredit, isCorrect);
    const now = new Date();

    await tx.orm.public.StudyAttempt.create({
      studySessionId: session.id,
      flashcardId,
      isCorrect,
      game: play.game,
      answeredAt: now,
    });
    await tx.orm.public.NormalSessionCard.upsert({
      create: { studySessionId: session.id, flashcardId, credit },
      update: { credit },
    });
    await tx.orm.public.NormalRoundCard
      .where({ roundId, flashcardId })
      .updateFirst({
        firstAnswerCorrect: isCorrect,
        knownAt: isCorrect ? now : null,
      });

    if (round.queue.length === 1) {
      await tx.orm.public.NormalRound
        .where({ id: roundId })
        .updateFirst({ endedAt: now });
      const { learnedCount, totalCount } = await countCards(tx, session);
      if (learnedCount === totalCount) {
        await endSession(tx, session.id);
      }
    }
  }

  return changeSession(userId, sessionId, play, saveAnswer, flashcardId);
}

export type QuizAnswer = {
  roundId: number;
  flashcardId: number;
  /** The chosen or typed text; null for "Don’t know". */
  answer: string | null;
};

/**
 * Checks an answer in a quiz and saves the result. A wrong typed answer is
 * only checked: it is saved with `answerCard` once the user has decided
 * whether it was right after all.
 */
export async function answerQuestion(
  userId: number,
  sessionId: number,
  play: { game: Exclude<Game, "flashcards">; direction: Direction },
  { roundId, flashcardId, answer }: QuizAnswer,
): Promise<{ state: NormalSessionState; feedback: AnswerFeedback | null }> {
  const session = await findSession(userId, sessionId);
  const state = await loadNormalSession(session, play);
  const isCurrent =
    state.round?.id === roundId && state.current?.flashcardId === flashcardId;
  const loaded = isCurrent
    ? await loadItem(session, play, roundId, flashcardId)
    : null;
  if (
    !loaded ||
    // The owner has just changed the answers: they are shown again.
    !canAnswer(loaded, play.game, answer)
  ) {
    return { state, feedback: null };
  }

  const feedback = checkAnswer(loaded, play.game, answer);
  const isSaved =
    play.game === "multiple_choice" ||
    feedback.verdict !== "wrong" ||
    answer === null;

  return {
    state: isSaved
      ? await answerCard(userId, sessionId, play, {
          roundId,
          flashcardId,
          isCorrect: feedback.verdict !== "wrong",
        })
      : state,
    feedback: { ...feedback, isSaved },
  };
}
