import "server-only";

import type {
  AnswerFeedback,
  FsrsCounts,
  FsrsQuestion,
  FsrsSessionState,
} from "@/components/study/types";
import { canAccessStudySet } from "@/lib/authorization/study-sets";
import { readFsrsSettings } from "@/lib/study/fsrs-settings";
import { dayNumber, dayStart, type DayClock } from "@/lib/study/fsrs/day";
import { dueAfter } from "@/lib/study/fsrs/due";
import type { DueCounts } from "@/lib/study/fsrs/fuzz";
import { answerLabel } from "@/lib/study/fsrs/interval-label";
import {
  savedMemory,
  type Rating,
  RATINGS,
} from "@/lib/study/fsrs/memory";
import {
  buildQueue,
  EMPTY_DAY,
  queueKind,
  type DayProgress,
  type Queue,
  type QueueCard,
  type QueueKind,
} from "@/lib/study/fsrs/queue";
import {
  isLeech,
  NEW_CARD,
  nextOutcomes,
  type Card,
} from "@/lib/study/fsrs/scheduler";
import {
  otherSide,
  type Direction,
  type Game,
  type Play,
  type Side,
} from "@/lib/study/games";
import { SessionClosedError } from "@/lib/study/normal-session-store";
import { seededRandom } from "@/lib/study/random";
import {
  canAnswer,
  checkAnswer,
  loadQuestionItem,
  toQuestion,
} from "@/lib/study/study-question";
import { db } from "@/prisma/db";

type Client = Pick<typeof db, "orm">;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** As in Anki, a long break while answering does not count. */
const MAX_RESPONSE_TIME_MS = 60_000;

const SIDES: Record<Direction, readonly Side[]> = {
  forward: ["front"],
  reverse: ["back"],
  mixed: ["front", "back"],
};

const SESSION_FIELDS = [
  "id",
  "studySetId",
  "fsrsSettings",
  "timeZone",
  "dayRolloverHour",
  "endedAt",
] as const;

type Session = {
  id: number;
  studySetId: number;
  fsrsSettings: unknown;
  timeZone: string | null;
  dayRolloverHour: number | null;
};

type SavedCard = {
  flashcardId: number;
  questionSide: Side;
  state: Card["state"];
  learningStep: number | null;
  stability: number;
  difficulty: number;
  dueAt: Date;
  lastReviewedAt: Date;
  scheduledDays: number;
  repetitions: number;
  lapses: number;
};

/** The settings of a session and the day it is now. */
function contextOf(session: Session, now: Date) {
  const clock: DayClock = {
    timeZone: session.timeZone ?? "UTC",
    rolloverHour: session.dayRolloverHour ?? 4,
  };
  const day = dayNumber(now, clock);
  // Most cards are due at the start of some day, so the same moments repeat.
  const days = new Map<number, number>();
  const dayOf = (at: Date) => {
    const time = at.getTime();
    const known = days.get(time) ?? dayNumber(at, clock);
    days.set(time, known);
    return known;
  };
  return {
    settings: readFsrsSettings(session.fsrsSettings),
    clock,
    now,
    day,
    dayStartsAt: dayStart(day, clock),
    dayEndsAt: dayStart(day + 1, clock),
    dayOf,
    isWholeDays: (dueAt: Date) =>
      dayStart(dayOf(dueAt), clock).getTime() === dueAt.getTime(),
  };
}

type Context = ReturnType<typeof contextOf>;

function cardKey(flashcardId: number, side: Side) {
  return `${flashcardId}-${side}`;
}

/** Everything about the session that the queue depends on. */
async function loadProgress(client: Client, session: Session, context: Context) {
  const [flashcards, cards, day] = await Promise.all([
    client.orm.public.Flashcard
      .where({ studySetId: session.studySetId })
      .select("id", "position")
      .orderBy((flashcard) => flashcard.position.asc())
      .orderBy((flashcard) => flashcard.id.asc())
      .all(),
    client.orm.public.FsrsCard
      .where({ studySessionId: session.id })
      .select(
        "flashcardId",
        "questionSide",
        "state",
        "learningStep",
        "stability",
        "difficulty",
        "dueAt",
        "lastReviewedAt",
        "scheduledDays",
        "repetitions",
        "lapses",
      )
      .all(),
    client.orm.public.FsrsDay
      .where({ studySessionId: session.id, dayStartsAt: context.dayStartsAt })
      .select(
        "newStudied",
        "reviewsStudied",
        "interdayStudied",
        "extraNew",
        "extraReviews",
      )
      .first(),
  ]);
  return {
    flashcards,
    cards: new Map<string, SavedCard>(
      cards.map((card) => [cardKey(card.flashcardId, card.questionSide), card]),
    ),
    day: day ?? EMPTY_DAY,
  };
}

type Progress = Awaited<ReturnType<typeof loadProgress>>;

function queueFor(
  { flashcards, cards, day }: Progress,
  context: Context,
  direction: Direction,
  extra: Pick<DayProgress, "extraNew" | "extraReviews"> = day,
): Queue<QueueCard> {
  return buildQueue(
    flashcards.flatMap(({ id }, position) =>
      SIDES[direction].map((side): QueueCard => {
        const card = cards.get(cardKey(id, side));
        return {
          flashcardId: id,
          side,
          position,
          state: card?.state ?? "new",
          dueAt: card?.dueAt ?? null,
          lastReviewedAt: card?.lastReviewedAt ?? null,
        };
      }),
    ),
    context.settings,
    { ...day, ...extra },
    context,
    context.isWholeDays,
  );
}

/** Extends today's limits by one more daily portion. */
function nextExtension({ day }: Progress, { settings }: Context) {
  return {
    extraNew: day.extraNew + settings.newCardsPerDay,
    extraReviews: day.extraReviews + settings.maximumReviewsPerDay,
  };
}

/** How many cards are due on the following days; see fuzz.ts. */
function countDue(
  cards: Iterable<SavedCard>,
  context: Context,
  flashcardId: number,
  side: Side,
): DueCounts {
  const due = new Map<number, number>();
  const otherSideDays: number[] = [];
  for (const card of cards) {
    if (queueKind(card, context.isWholeDays) === "learning") {
      continue;
    }
    const day = context.dayOf(card.dueAt) - context.day;
    if (day >= 0) {
      due.set(day, (due.get(day) ?? 0) + 1);
      if (
        card.flashcardId === flashcardId &&
        card.questionSide === otherSide(side)
      ) {
        otherSideDays.push(day);
      }
    }
  }
  return { cards: due, otherSideDays };
}

/** What each rating would do, and when the card would then be due. */
function scheduleCard(
  session: Session,
  context: Context,
  progress: Pick<Progress, "cards">,
  flashcardId: number,
  side: Side,
) {
  const saved = progress.cards.get(cardKey(flashcardId, side)) ?? null;
  const repetitions = saved?.repetitions ?? 0;
  const card: Card = saved
    ? {
        state: saved.state,
        learningStep: saved.learningStep,
        memory: { stability: saved.stability, difficulty: saved.difficulty },
        scheduledDays: saved.scheduledDays,
        lapses: saved.lapses,
      }
    : NEW_CARD;
  const elapsedDays = saved
    ? Math.max(context.day - context.dayOf(saved.lastReviewedAt), 0)
    : 0;
  // The same until the card is answered, so the buttons tell the truth.
  const random = seededRandom(
    `fsrs-${session.id}-${flashcardId}-${side}-${repetitions}`,
  )();
  const outcomes = nextOutcomes(card, elapsedDays, context.settings, {
    random,
    due: countDue(progress.cards.values(), context, flashcardId, side),
  });
  return { saved, repetitions, elapsedDays, random, outcomes };
}

/** The last answer of today. Only one from this session's FSRS reviews. */
async function findUndoable(
  client: Client,
  session: Session,
  { dayStartsAt }: Context,
) {
  const attempt = await client.orm.public.StudyAttempt
    .where({ studySessionId: session.id })
    .where((attempt) => attempt.answeredAt.gte(dayStartsAt))
    .orderBy((attempt) => attempt.answeredAt.desc())
    .orderBy((attempt) => attempt.id.desc())
    .first();
  return attempt?.rating && attempt.questionSide ? attempt : null;
}

function choicesSeed(
  session: Session,
  flashcardId: number,
  side: Side,
  repetitions: number,
) {
  return `choices-${session.id}-${flashcardId}-${side}-${repetitions}`;
}

/** `preferred` is shown first if it can be answered today. */
export async function loadFsrsSession(
  session: Session,
  { game, direction }: Play,
  preferred?: { flashcardId: number; side: Side },
): Promise<FsrsSessionState> {
  const context = contextOf(session, new Date());
  const [progress, undoable] = await Promise.all([
    loadProgress(db, session, context),
    findUndoable(db, session, context),
  ]);
  const queue = queueFor(progress, context, direction);
  const { day, flashcards } = progress;
  const state: FsrsSessionState = {
    status: "finished",
    counts: queue.counts,
    studiedToday: day.newStudied + day.reviewsStudied,
    current: null,
    waitSeconds: null,
    extension: null,
    undoableAttemptId: undoable?.id ?? null,
  };
  if (flashcards.length === 0) {
    return { ...state, status: "empty" };
  }

  let next: { flashcardId: number; side: Side; kind: QueueKind } | null =
    queue.next && { ...queue.next.card, kind: queue.next.kind };
  if (preferred && next && SIDES[direction].includes(preferred.side)) {
    const card = progress.cards.get(
      cardKey(preferred.flashcardId, preferred.side),
    );
    next = {
      ...preferred,
      kind: card ? queueKind(card, context.isWholeDays) : "new",
    };
  }
  if (!next) {
    const extended = queueFor(
      progress,
      context,
      direction,
      nextExtension(progress, context),
    );
    const extension = {
      new: extended.counts.new,
      // Steps that ended on a later day use the limit of reviews too.
      review: extended.counts.review + extended.counts.learning,
    };
    return {
      ...state,
      status: queue.nextLearningAt ? "waiting" : "finished",
      waitSeconds:
        queue.nextLearningAt &&
        Math.ceil(
          (queue.nextLearningAt.getTime() - context.now.getTime()) / 1000,
        ),
      extension: extension.new + extension.review > 0 ? extension : null,
    };
  }

  const { flashcardId, side, kind } = next;
  const { saved, repetitions, outcomes, random } = scheduleCard(
    session,
    context,
    progress,
    flashcardId,
    side,
  );
  const item = await loadQuestionItem({
    studySetId: session.studySetId,
    flashcardId,
    game,
    side,
    choicesSeed: choicesSeed(session, flashcardId, side, repetitions),
  });
  if (!item) {
    // Deleted a moment ago; the rest is still there.
    return loadFsrsSession(session, { game, direction });
  }

  const intervals = {} as FsrsQuestion["intervals"];
  for (const rating of RATINGS) {
    intervals[rating] = answerLabel(
      dueAfter(outcomes[rating].interval, context.now, context.clock, random)
        .seconds,
    );
  }
  return {
    ...state,
    status: "question",
    current: {
      ...toQuestion(item, game),
      kind,
      repetitions,
      intervals,
      isLeech: isLeech(saved?.lapses ?? 0),
    },
  };
}

/** Finds an active FSRS session its user can still see. */
async function findSession(userId: number, sessionId: number) {
  const session = await db.orm.public.StudySession
    .where({ id: sessionId, userId, mode: "spaced_repetition" })
    .select(...SESSION_FIELDS)
    .first();
  if (!session || !(await canAccessStudySet(userId, session.studySetId))) {
    throw new SessionClosedError("unavailable");
  }
  if (session.endedAt) {
    throw new SessionClosedError("canceled");
  }
  return session;
}

/** The state of a session that is already open in the browser. */
export async function loadActiveFsrsSession(
  userId: number,
  sessionId: number,
  play: Play,
) {
  return loadFsrsSession(await findSession(userId, sessionId), play);
}

/**
 * Runs a change of an active FSRS session, one at a time for each session. An
 * item passed to the change cannot be deleted until it is saved.
 */
async function changeSession(
  session: Session,
  change: (tx: Transaction, context: Context) => Promise<void>,
  flashcardId?: number,
) {
  await db.transaction(async (tx) => {
    if (flashcardId !== undefined) {
      // Before the session: deleting a set locks them in the same order.
      const flashcard = await tx.orm.public.Flashcard
        .where({ id: flashcardId, studySetId: session.studySetId })
        .select("id")
        .forKeyShare()
        .first();
      if (!flashcard) {
        return;
      }
    }
    const locked = await tx.orm.public.StudySession
      .where({ id: session.id })
      .select("id", "endedAt")
      .forNoKeyUpdate()
      .first();
    if (!locked) {
      throw new SessionClosedError("unavailable");
    }
    if (locked.endedAt) {
      throw new SessionClosedError("canceled");
    }
    await change(tx, contextOf(session, new Date()));
  });
}

/** Adds to the counters of today; below zero is not possible. */
async function changeDay(
  tx: Transaction,
  session: Session,
  { dayStartsAt }: Context,
  change: (day: DayProgress) => Partial<DayProgress>,
) {
  const key = { studySessionId: session.id, dayStartsAt };
  const day = await tx.orm.public.FsrsDay.where(key).first();
  const changes = change(day ?? EMPTY_DAY);
  await tx.orm.public.FsrsDay.upsert({
    create: { ...key, ...changes },
    update: changes,
  });
}

/** An answer counts towards the limit of the queue the card came from. */
function countAnswer(day: DayProgress, kind: QueueKind, change: 1 | -1) {
  const add = (count: number) => Math.max(count + change, 0);
  if (kind === "new") {
    return { newStudied: add(day.newStudied) };
  }
  if (kind === "review") {
    return { reviewsStudied: add(day.reviewsStudied) };
  }
  return {
    reviewsStudied: add(day.reviewsStudied),
    interdayStudied: add(day.interdayStudied),
  };
}

export type CardRef = {
  flashcardId: number;
  side: Side;
  /** Answers saved when the card was shown. */
  repetitions: number;
};

/** Checks an answer in a quiz. Nothing is saved until the user rates it. */
export async function checkFsrsAnswer(
  userId: number,
  sessionId: number,
  { game, direction }: { game: Exclude<Game, "flashcards">; direction: Direction },
  { flashcardId, side, repetitions }: CardRef,
  answer: string | null,
): Promise<{
  /** Set instead of the feedback when the question is out of date. */
  state: FsrsSessionState | null;
  feedback: AnswerFeedback | null;
}> {
  const session = await findSession(userId, sessionId);
  const [card, item] = await Promise.all([
    db.orm.public.FsrsCard
      .where({ studySessionId: session.id, flashcardId, questionSide: side })
      .select("repetitions")
      .first(),
    loadQuestionItem({
      studySetId: session.studySetId,
      flashcardId,
      game,
      side,
      choicesSeed: choicesSeed(session, flashcardId, side, repetitions),
    }),
  ]);
  if (
    !item ||
    (card?.repetitions ?? 0) !== repetitions ||
    !canAnswer(item, game, answer)
  ) {
    return {
      state: await loadFsrsSession(session, { game, direction }),
      feedback: null,
    };
  }
  return {
    state: null,
    feedback: { ...checkAnswer(item, game, answer), isSaved: false },
  };
}

/**
 * Saves a rating and plans the next review. If the card has been answered in
 * the meantime, e.g. by a double click or in another tab, nothing changes.
 */
export async function rateCard(
  userId: number,
  sessionId: number,
  play: Play,
  { flashcardId, side, repetitions }: CardRef,
  rating: Rating,
  responseTimeMs: number,
): Promise<{ state: FsrsSessionState; becameLeech: boolean }> {
  const session = await findSession(userId, sessionId);
  let becameLeech = false;

  async function saveRating(tx: Transaction, context: Context) {
    const rows = await tx.orm.public.FsrsCard
      .where({ studySessionId: session.id })
      .all();
    const cards = new Map<string, SavedCard>(
      rows.map((card) => [cardKey(card.flashcardId, card.questionSide), card]),
    );
    const scheduled = scheduleCard(session, context, { cards }, flashcardId, side);
    const { saved, elapsedDays, random } = scheduled;
    if (scheduled.repetitions !== repetitions) {
      return;
    }

    const outcome = scheduled.outcomes[rating];
    const { state, learningStep, scheduledDays, lapses } = outcome.card;
    const memory = savedMemory(outcome.card.memory);
    const { dueAt, seconds } = dueAfter(
      outcome.interval,
      context.now,
      context.clock,
      random,
    );
    const isLearning = "seconds" in outcome.interval;
    const key = {
      studySessionId: session.id,
      flashcardId,
      questionSide: side,
    };
    const next = {
      state,
      learningStep,
      ...memory,
      dueAt,
      lastReviewedAt: context.now,
      scheduledDays,
      repetitions: repetitions + 1,
      lapses,
    };
    becameLeech = outcome.isLeech;

    await tx.orm.public.FsrsCard.upsert({
      create: { ...key, ...next },
      update: next,
    });
    await tx.orm.public.StudyAttempt.create({
      ...key,
      isCorrect: rating !== "again",
      game: play.game,
      rating,
      reviewStateBefore: saved?.state ?? "new",
      reviewStateAfter: state,
      learningStepBefore: saved?.learningStep ?? null,
      learningStepAfter: learningStep,
      elapsedDays,
      previousScheduledDays: saved?.scheduledDays ?? 0,
      scheduledDays,
      scheduledIntervalSeconds: isLearning ? seconds : null,
      previousReviewedAt: saved?.lastReviewedAt ?? null,
      previousDueAt: saved?.dueAt ?? null,
      nextDueAt: dueAt,
      previousStability: saved?.stability ?? null,
      stability: memory.stability,
      previousDifficulty: saved?.difficulty ?? null,
      difficulty: memory.difficulty,
      responseTimeMs: Math.min(responseTimeMs, MAX_RESPONSE_TIME_MS),
      answeredAt: context.now,
    });

    const kind = saved ? queueKind(saved, context.isWholeDays) : "new";
    if (kind !== "learning") {
      await changeDay(tx, session, context, (day) => countAnswer(day, kind, 1));
    }
  }

  await changeSession(session, saveRating, flashcardId);
  return { state: await loadFsrsSession(session, play), becameLeech };
}

/** Takes back the given answer if it is still the last one of today. */
export async function undoRating(
  userId: number,
  sessionId: number,
  play: Play,
  attemptId: number,
): Promise<FsrsSessionState> {
  const session = await findSession(userId, sessionId);
  let undone: { flashcardId: number; side: Side } | undefined;

  await changeSession(session, async (tx, context) => {
    const attempt = await findUndoable(tx, session, context);
    if (!attempt?.questionSide || attempt.id !== attemptId) {
      return;
    }

    const {
      flashcardId,
      questionSide,
      rating,
      reviewStateBefore,
      learningStepBefore,
      previousScheduledDays,
      previousReviewedAt,
      previousDueAt,
      previousStability,
      previousDifficulty,
    } = attempt;
    const card = tx.orm.public.FsrsCard.where({
      studySessionId: session.id,
      flashcardId,
      questionSide,
    });
    let kind: QueueKind = "new";
    if (
      reviewStateBefore === null ||
      reviewStateBefore === "new" ||
      previousDueAt === null ||
      previousReviewedAt === null ||
      previousStability === null ||
      previousDifficulty === null
    ) {
      // It was new, and a new card has no row.
      await card.deleteAll();
    } else {
      const current = await card.select("repetitions", "lapses").first();
      const wasLapse = reviewStateBefore === "review" && rating === "again";
      await card.updateAll({
        state: reviewStateBefore,
        learningStep: learningStepBefore,
        stability: previousStability,
        difficulty: previousDifficulty,
        dueAt: previousDueAt,
        lastReviewedAt: previousReviewedAt,
        scheduledDays: previousScheduledDays ?? 0,
        repetitions: Math.max((current?.repetitions ?? 1) - 1, 0),
        lapses: Math.max((current?.lapses ?? 0) - (wasLapse ? 1 : 0), 0),
      });
      kind = queueKind(
        { state: reviewStateBefore, dueAt: previousDueAt },
        context.isWholeDays,
      );
    }
    await tx.orm.public.StudyAttempt.where({ id: attemptId }).deleteAll();
    if (kind !== "learning") {
      await changeDay(tx, session, context, (day) =>
        countAnswer(day, kind, -1),
      );
    }
    undone = { flashcardId, side: questionSide };
  });

  return loadFsrsSession(session, play, undone);
}

/** One more daily portion, for today only, once today's is used up. */
export async function extendToday(
  userId: number,
  sessionId: number,
  play: Play,
): Promise<FsrsSessionState> {
  const session = await findSession(userId, sessionId);

  await changeSession(session, async (tx, context) => {
    const progress = await loadProgress(tx, session, context);
    // A second click must not extend the limits again.
    if (!queueFor(progress, context, play.direction).next) {
      await changeDay(tx, session, context, () =>
        nextExtension(progress, context),
      );
    }
  });

  return loadFsrsSession(session, play);
}

/** Cards left for today in every direction. */
export async function loadSessionCounts(
  userId: number,
  sessionId: number,
): Promise<Record<Direction, FsrsCounts> | null> {
  let session: Session;
  try {
    session = await findSession(userId, sessionId);
  } catch (error) {
    if (error instanceof SessionClosedError) {
      return null;
    }
    throw error;
  }
  const context = contextOf(session, new Date());
  const progress = await loadProgress(db, session, context);
  const countsOf = (direction: Direction) =>
    queueFor(progress, context, direction).counts;
  return {
    forward: countsOf("forward"),
    reverse: countsOf("reverse"),
    mixed: countsOf("mixed"),
  };
}
