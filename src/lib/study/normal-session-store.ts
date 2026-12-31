import "server-only";

import type {
  NormalSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import {
  isLearned,
  nextCredit,
  REQUIRED_CREDIT,
  shuffle,
} from "@/lib/study/normal-session";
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

export async function loadNormalSession(
  session: ActiveSession & { endedAt: Date | null },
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
  if (!next) {
    return { ...state, status: "ready" };
  }

  const [card, credit] = await Promise.all([
    db.orm.public.Flashcard
      .where({ id: next.flashcardId })
      .select("id", "front", "back", "explanation", "position")
      .include("images", (images) =>
        images.select("id", "side", "width", "height"),
      )
      .first(),
    findCredit(db, session.id, next.flashcardId),
  ]);
  // Null only when the item was deleted a moment ago; starting a round again
  // continues with the rest.
  return card
    ? {
        ...state,
        status: "round",
        current: { card, credit },
      }
    : { ...state, status: "ready" };
}

/**
 * Runs a change of an active normal session, one at a time for each session,
 * and returns the session's new state. Items passed to the change cannot be
 * deleted until it is saved: all items of the set, or only the given one.
 */
async function changeSession(
  userId: number,
  sessionId: number,
  change: (
    tx: Transaction,
    session: ActiveSession,
    flashcardIds: number[],
  ) => Promise<void>,
  flashcardId?: number,
) {
  const found = await db.orm.public.StudySession
    .where({ id: sessionId, userId, mode: "normal" })
    .select("studySetId")
    .first();
  if (!found || !(await canAccessStudySet(userId, found.studySetId))) {
    throw new SessionClosedError("unavailable");
  }

  await db.transaction(async (tx) => {
    // Before the session: deleting a set locks them in the same order.
    const flashcards = await tx.orm.public.Flashcard
      .where({
        studySetId: found.studySetId,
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
  return loadNormalSession(session);
}

function endSession(tx: Transaction, sessionId: number) {
  return tx.orm.public.StudySession
    .where({ id: sessionId })
    .updateFirst({ endedAt: new Date() });
}

/** Starts the next round, or keeps the one in progress. */
export function startRound(userId: number, sessionId: number) {
  return changeSession(userId, sessionId, async (tx, session, flashcardIds) => {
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
export function answerCard(userId: number, sessionId: number, answer: Answer) {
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

  return changeSession(userId, sessionId, saveAnswer, flashcardId);
}
