import "dotenv/config";
import { hashPassword } from "../lib/auth/password.js";
import { db } from "./db.js";
import type { Models } from "./contract.d.js";

const DEFAULT_SEED_PASSWORD = "ZAQ!2wsx";

type StudyCardState = "new" | "learning" | "review" | "relearning";

type StudyReviewSnapshot = {
  reviewStateBefore: StudyCardState;
  reviewStateAfter: StudyCardState;
  learningStepBefore: number | null;
  learningStepAfter: number | null;
  elapsedDays: number;
  previousScheduledDays: number;
  scheduledDays: number;
  scheduledIntervalSeconds: number | null;
  previousDueAt: Date;
  nextDueAt: Date;
  previousStability: number;
  stability: number;
  previousDifficulty: number;
  difficulty: number;
};

type FsrsSettingsSnapshot = Pick<
  Models.public_StudyPreset,
  | "algorithmVersion"
  | "desiredRetention"
  | "fsrsParameters"
  | "learningStepsSeconds"
  | "relearningStepsSeconds"
  | "maximumIntervalDays"
  | "newCardsPerDay"
  | "maximumReviewsPerDay"
>;

function createFsrsSettingsSnapshot(
  preset: FsrsSettingsSnapshot,
): FsrsSettingsSnapshot {
  return {
    algorithmVersion: preset.algorithmVersion,
    desiredRetention: preset.desiredRetention,
    fsrsParameters: preset.fsrsParameters,
    learningStepsSeconds: preset.learningStepsSeconds,
    relearningStepsSeconds: preset.relearningStepsSeconds,
    maximumIntervalDays: preset.maximumIntervalDays,
    newCardsPerDay: preset.newCardsPerDay,
    maximumReviewsPerDay: preset.maximumReviewsPerDay,
  };
}

async function createFixturePasswordHash() {
  return hashPassword(DEFAULT_SEED_PASSWORD);
}

function assertDevelopmentDatabase() {
  if (process.env["NODE_ENV"] === "production") {
    throw new Error("The development seed cannot run in production.");
  }

  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) {
    throw new Error("DATABASE_URL must be set before running the seed.");
  }

  let hostname: string;
  try {
    hostname = new URL(connectionString).hostname.toLowerCase();
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
  }

  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname)) {
    throw new Error("The development seed only runs against a local database.");
  }
}

async function seed() {
  assertDevelopmentDatabase();
  const passwordHash = await createFixturePasswordHash();

  await db.transaction(async (tx) => {
    async function ensureStudyPreset(userId: number) {
      const existing = await tx.orm.public.StudyPreset.where({
        userId,
        name: "Default",
      }).first();

      if (existing) {
        return existing;
      }

      return tx.orm.public.StudyPreset.create({
        userId,
        name: "Default",
      });
    }

    async function ensureUser(email: string, name: string) {
      const existing = await tx.orm.public.User.where({ email }).first();

      if (existing) {
        const updated = await tx.orm.public.User.where({
          id: existing.id,
        }).updateFirst({ passwordHash });

        return updated ?? existing;
      }

      return tx.orm.public.User.create({
        email,
        name,
        passwordHash,
      });
    }

    async function ensureStudySet(
      ownerId: number,
      title: string,
      description: string,
      isPublic: boolean,
    ) {
      const existing = await tx.orm.public.StudySet.where({
        ownerId,
        title,
      }).first();

      if (existing) {
        return existing;
      }

      return tx.orm.public.StudySet.create({
        ownerId,
        title,
        description,
        isPublic,
      });
    }

    async function ensureFriendship(firstUserId: number, secondUserId: number) {
      if (firstUserId === secondUserId) {
        throw new Error("A user cannot be friends with themselves.");
      }

      const userId = Math.min(firstUserId, secondUserId);
      const friendId = Math.max(firstUserId, secondUserId);
      const existing = await tx.orm.public.Friendship.where({
        userId,
        friendId,
      }).first();

      if (!existing) {
        await tx.orm.public.Friendship.create({ userId, friendId });
      }
    }

    async function ensureStudySetPin(userId: number, studySetId: number) {
      const existing = await tx.orm.public.StudySetPin.where({
        userId,
        studySetId,
      }).first();

      if (existing) {
        return existing;
      }

      return tx.orm.public.StudySetPin.create({
        userId,
        studySetId,
      });
    }

    async function ensureFlashcards(
      studySetId: number,
      seeds: { front: string; back: string; position: number }[],
    ) {
      const cards = [];

      for (const flashcard of seeds) {
        const existing = await tx.orm.public.Flashcard.where({
          studySetId,
          front: flashcard.front,
        }).first();

        cards.push(
          existing ??
            (await tx.orm.public.Flashcard.create({
              studySetId,
              ...flashcard,
            })),
        );
      }

      return cards;
    }

    async function ensureStudySession(
      userId: number,
      studySetId: number,
      mode: "normal" | "spaced_repetition",
      startedAt: Date,
      endedAt: Date,
      studyPresetId: number | null,
      timeZone: string | null,
      dayRolloverHour: number | null,
      fsrsSettings: FsrsSettingsSnapshot | null,
    ) {
      const existing = await tx.orm.public.StudySession.where({
        userId,
        studySetId,
        mode,
        startedAt,
      }).first();

      if (existing) {
        if (
          mode === "spaced_repetition" &&
          (existing.studyPresetId === null || existing.fsrsSettings === null)
        ) {
          const updated = await tx.orm.public.StudySession.where({
            id: existing.id,
          }).updateFirst({
            studyPresetId,
            timeZone,
            dayRolloverHour,
            fsrsSettings,
          });

          return updated ?? existing;
        }

        return existing;
      }

      return tx.orm.public.StudySession.create({
        userId,
        studySetId,
        mode,
        startedAt,
        endedAt,
        cancelledAt: null,
        fsrsSettings,
        studyPresetId,
        timeZone,
        dayRolloverHour,
      });
    }

    async function ensureAttempt(
      studySessionId: number,
      flashcardId: number,
      isCorrect: boolean,
      rating: "again" | "hard" | "good" | "easy" | null,
      responseTimeMs: number,
      answeredAt: Date,
      snapshot: StudyReviewSnapshot | null = null,
    ) {
      const existing = await tx.orm.public.StudyAttempt.where({
        studySessionId,
        flashcardId,
        answeredAt,
      }).first();

      if (existing) {
        if (snapshot && existing.reviewStateBefore === null) {
          const updated = await tx.orm.public.StudyAttempt.where({
            id: existing.id,
          }).updateFirst(snapshot);

          return updated ?? existing;
        }

        return existing;
      }

      return tx.orm.public.StudyAttempt.create({
        studySessionId,
        flashcardId,
        isCorrect,
        rating,
        responseTimeMs,
        answeredAt,
        ...(snapshot ?? {}),
      });
    }

    async function ensureProgress(
      userId: number,
      flashcardId: number,
      nextReviewAt: Date,
      lastReviewedAt: Date,
      state: "review" | "relearning",
      learningStep: number | null,
      stability: number,
      difficulty: number,
      scheduledDays: number,
      legacyIntervalDays: number,
      legacyEaseFactor: number,
      repetitions: number,
      lapses: number,
    ) {
      const existing = await tx.orm.public.FlashcardProgress.where({
        userId,
        flashcardId,
      }).first();

      if (existing) {
        if (existing.stability === null || existing.difficulty === null) {
          const updated = await tx.orm.public.FlashcardProgress.where({
            userId,
            flashcardId,
          }).updateFirst({
            nextReviewAt,
            lastReviewedAt,
            state,
            learningStep,
            stability,
            difficulty,
            scheduledDays,
          });

          return updated ?? existing;
        }

        return existing;
      }

      return tx.orm.public.FlashcardProgress.create({
        userId,
        flashcardId,
        nextReviewAt,
        lastReviewedAt,
        state,
        learningStep,
        stability,
        difficulty,
        scheduledDays,
        legacyIntervalDays,
        legacyEaseFactor,
        repetitions,
        lapses,
      });
    }

    const owner = await ensureUser("demo@memleak.local", "Demo Owner");
    const reader = await ensureUser("reader@memleak.local", "Demo Reader");
    await ensureFriendship(owner.id, reader.id);
    const ownerPreset = await ensureStudyPreset(owner.id);
    await ensureStudyPreset(reader.id);

    const publicSet = await ensureStudySet(
      owner.id,
      "English basics",
      "A public starter set with everyday English words.",
      true,
    );
    const sharedSet = await ensureStudySet(
      owner.id,
      "Travel phrases",
      "A private set shared with the demo reader.",
      false,
    );
    const readerPublicSet = await ensureStudySet(
      reader.id,
      "Spanish basics",
      "A public starter set shared by the demo reader.",
      true,
    );

    await ensureStudySetPin(reader.id, publicSet.id);

    const publicCards = await ensureFlashcards(publicSet.id, [
      { front: "hello", back: "cześć", position: 0 },
      { front: "good morning", back: "dzień dobry", position: 1 },
      { front: "thank you", back: "dziękuję", position: 2 },
    ]);
    const sharedCards = await ensureFlashcards(sharedSet.id, [
      {
        front: "Where is the train station?",
        back: "Gdzie jest dworzec?",
        position: 0,
      },
      {
        front: "I would like a coffee, please.",
        back: "Poproszę kawę.",
        position: 1,
      },
    ]);
    await ensureFlashcards(readerPublicSet.id, [
      { front: "hola", back: "cześć", position: 0 },
      { front: "por favor", back: "proszę", position: 1 },
      { front: "gracias", back: "dziękuję", position: 2 },
    ]);

    const existingShare = await tx.orm.public.StudySetShare.where({
      studySetId: sharedSet.id,
      userId: reader.id,
    }).first();

    if (!existingShare) {
      await tx.orm.public.StudySetShare.create({
        studySetId: sharedSet.id,
        userId: reader.id,
        permission: "read",
      });
    }

    const normalStartedAt = new Date("2026-12-20T10:00:00.000Z");
    const normalSession = await ensureStudySession(
      owner.id,
      publicSet.id,
      "normal",
      normalStartedAt,
      new Date("2026-12-20T10:08:00.000Z"),
      null,
      null,
      null,
      null,
    );

    await ensureAttempt(
      normalSession.id,
      publicCards[0]!.id,
      true,
      null,
      2400,
      new Date("2026-12-20T10:02:00.000Z"),
    );
    await ensureAttempt(
      normalSession.id,
      publicCards[1]!.id,
      false,
      null,
      5100,
      new Date("2026-12-20T10:04:00.000Z"),
    );

    const spacedStartedAt = new Date("2026-12-21T09:00:00.000Z");
    const spacedSession = await ensureStudySession(
      owner.id,
      sharedSet.id,
      "spaced_repetition",
      spacedStartedAt,
      new Date("2026-12-21T09:06:00.000Z"),
      ownerPreset.id,
      owner.timeZone,
      owner.dayRolloverHour,
      createFsrsSettingsSnapshot(ownerPreset),
    );

    await ensureAttempt(
      spacedSession.id,
      sharedCards[0]!.id,
      true,
      "good",
      3100,
      new Date("2026-12-21T09:02:00.000Z"),
      {
        reviewStateBefore: "review",
        reviewStateAfter: "review",
        learningStepBefore: null,
        learningStepAfter: null,
        elapsedDays: 7,
        previousScheduledDays: 7,
        scheduledDays: 7,
        scheduledIntervalSeconds: null,
        previousDueAt: new Date("2026-12-21T09:02:00.000Z"),
        nextDueAt: new Date("2026-12-28T09:02:00.000Z"),
        previousStability: 4.2,
        stability: 6.5,
        previousDifficulty: 5.2,
        difficulty: 4.1,
      },
    );
    await ensureAttempt(
      spacedSession.id,
      sharedCards[1]!.id,
      false,
      "again",
      6400,
      new Date("2026-12-21T09:04:00.000Z"),
      {
        reviewStateBefore: "review",
        reviewStateAfter: "relearning",
        learningStepBefore: null,
        learningStepAfter: 0,
        elapsedDays: 3,
        previousScheduledDays: 3,
        scheduledDays: 0,
        scheduledIntervalSeconds: 600,
        previousDueAt: new Date("2026-12-21T09:04:00.000Z"),
        nextDueAt: new Date("2026-12-21T09:14:00.000Z"),
        previousStability: 3.8,
        stability: 3.5,
        previousDifficulty: 6.5,
        difficulty: 7.2,
      },
    );

    await ensureProgress(
      owner.id,
      sharedCards[0]!.id,
      new Date("2026-12-28T09:02:00.000Z"),
      new Date("2026-12-21T09:02:00.000Z"),
      "review",
      null,
      6.5,
      4.1,
      7,
      7,
      2.5,
      3,
      0,
    );
    await ensureProgress(
      owner.id,
      sharedCards[1]!.id,
      new Date("2026-12-21T09:14:00.000Z"),
      new Date("2026-12-21T09:04:00.000Z"),
      "relearning",
      0,
      3.5,
      7.2,
      0,
      1,
      2.3,
      0,
      1,
    );
  });

  console.log("Development seed data is ready.");
}

async function main() {
  try {
    await seed();
  } finally {
    await db.close();
  }
}

void main();
