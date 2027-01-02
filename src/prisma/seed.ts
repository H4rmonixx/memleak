import "dotenv/config";
import path from "node:path";
import sharp from "sharp";
import { hashPassword } from "../lib/auth/password.js";
import { readImage, removeImages, saveImage } from "../lib/images/image-storage";
import { processImage } from "../lib/images/process-image";
import type { Game } from "../lib/study/games";
import { dayNumber, dayStart } from "../lib/study/fsrs/day";
import { dueAfter } from "../lib/study/fsrs/due";
import { savedMemory, type Rating } from "../lib/study/fsrs/memory";
import {
  NEW_CARD,
  nextOutcomes,
  type Card,
  type Outcome,
} from "../lib/study/fsrs/scheduler";
import { readFsrsSettings } from "../lib/study/fsrs-settings";
import { nextCredit } from "../lib/study/normal-session";
import { db } from "./db.js";
import type { Models } from "./contract.d.js";

const DEFAULT_SEED_PASSWORD = "ZAQ!2wsx";

type FlashcardSeed = {
  front: string;
  back: string;
  position: number;
  acceptedAnswers?: string[];
  wrongAnswers?: string[];
  explanation?: string;
};

const PICTURE_CARDS: (Omit<FlashcardSeed, "position"> & {
  /** A drawing in seed-images, shown on the front. */
  image: string;
})[] = [
  { front: "apple", back: "jabłko", image: "apple" },
  { front: "house", back: "dom", image: "house", acceptedAnswers: ["domek"] },
  { front: "sun", back: "słońce", image: "sun" },
  {
    front: "tree",
    back: "drzewo",
    image: "tree",
    wrongAnswers: ["drewno"],
    explanation: "“Drewno” is wood, the material.",
  },
  {
    front: "car",
    back: "samochód",
    image: "car",
    acceptedAnswers: ["auto"],
    wrongAnswers: ["autobus", "ciężarówka"],
  },
  { front: "fish", back: "ryba", image: "fish" },
  {
    front: "umbrella",
    back: "parasol",
    image: "umbrella",
    acceptedAnswers: ["parasolka"],
  },
  { front: "boat", back: "łódka", image: "boat", acceptedAnswers: ["łódź"] },
];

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

/** Saves a drawing the same way as a photo added in the editor. */
async function saveDrawing(name: string) {
  const drawing = path.join(
    process.cwd(),
    "src/prisma/seed-images",
    `${name}.svg`,
  );
  const { full, thumbnail, ...details } = await processImage(
    await sharp(drawing).png().toBuffer(),
  );
  return { ...details, fileKey: await saveImage({ full, thumbnail }) };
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
  const savedFiles: string[] = [];

  try {
    await addRecords(passwordHash, savedFiles);
  } catch (error) {
    await removeImages(savedFiles);
    throw error;
  }

  console.log("Development seed data is ready.");
}

/** Adds the keys of new image files to `savedFiles`. */
async function addRecords(passwordHash: string, savedFiles: string[]) {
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
      seeds: FlashcardSeed[],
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

    async function ensureFrontImage(flashcardId: number, drawing: string) {
      const existing = await tx.orm.public.FlashcardImage.where({
        flashcardId,
        side: "front",
      }).first();

      if (existing) {
        // The files are not in the database, so they can be missing.
        if (await readImage(existing.fileKey, "full")) {
          return;
        }
        await tx.orm.public.FlashcardImage.where({
          id: existing.id,
        }).deleteAll();
      }

      const image = await saveDrawing(drawing);
      savedFiles.push(image.fileKey);
      await tx.orm.public.FlashcardImage.create({
        flashcardId,
        side: "front",
        ...image,
      });
    }

    /** Rounds of a completed session, as if the user had played them. */
    async function ensureRounds(
      studySessionId: number,
      startedAt: Date,
      rounds: {
        game: Game;
        answers: { flashcardId: number; isCorrect: boolean }[];
      }[],
    ) {
      const existing = await tx.orm.public.NormalRound.where({
        studySessionId,
      }).first();

      if (existing) {
        return;
      }

      const credits = new Map<number, number>();
      let answeredAt = startedAt;

      for (const [index, { game, answers }] of rounds.entries()) {
        const round = await tx.orm.public.NormalRound.create({
          studySessionId,
          number: index + 1,
          startedAt: answeredAt,
        });

        for (const [position, { flashcardId, isCorrect }] of answers.entries()) {
          answeredAt = new Date(answeredAt.getTime() + 48_000);
          credits.set(
            flashcardId,
            nextCredit(credits.get(flashcardId) ?? 0, isCorrect),
          );
          await tx.orm.public.NormalRoundCard.create({
            roundId: round.id,
            flashcardId,
            position,
            firstAnswerCorrect: isCorrect,
            knownAt: isCorrect ? answeredAt : null,
          });
          await tx.orm.public.StudyAttempt.create({
            studySessionId,
            flashcardId,
            isCorrect,
            game,
            answeredAt,
          });
        }
        await tx.orm.public.NormalRound.where({ id: round.id }).updateFirst({
          endedAt: answeredAt,
        });
      }

      for (const [flashcardId, credit] of credits) {
        await tx.orm.public.NormalSessionCard.create({
          studySessionId,
          flashcardId,
          credit,
        });
      }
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

    /**
     * An active FSRS session with cards in every state. The answers go through
     * the real scheduler, so the saved values are the ones the app would save.
     */
    async function ensureActiveFsrsSession(
      user: { id: number; timeZone: string; dayRolloverHour: number },
      studySetId: number,
      preset: FsrsSettingsSnapshot & { id: number },
      reviews: {
        flashcardId: number;
        answers: { daysAgo: number; rating: Rating }[];
      }[],
    ) {
      const existing = await tx.orm.public.StudySession.where({
        userId: user.id,
        studySetId,
        mode: "spaced_repetition",
      }).first();
      if (existing) {
        return;
      }

      const clock = {
        timeZone: user.timeZone,
        rolloverHour: user.dayRolloverHour,
      };
      const today = dayNumber(new Date(), clock);
      const settings = readFsrsSettings(createFsrsSettingsSnapshot(preset));
      const firstDay = Math.max(
        ...reviews.flatMap(({ answers }) =>
          answers.map(({ daysAgo }) => daysAgo),
        ),
      );
      const session = await tx.orm.public.StudySession.create({
        userId: user.id,
        studySetId,
        mode: "spaced_repetition",
        startedAt: dayStart(today - firstDay, clock),
        endedAt: null,
        cancelledAt: null,
        fsrsSettings: createFsrsSettingsSnapshot(preset),
        studyPresetId: preset.id,
        timeZone: user.timeZone,
        dayRolloverHour: user.dayRolloverHour,
      });
      const days = new Map<number, { new: number; review: number }>();

      for (const [index, { flashcardId, answers }] of reviews.entries()) {
        let card: Card = NEW_CARD;
        let previous: { at: Date; dueAt: Date } | null = null;

        for (const [step, { daysAgo, rating }] of answers.entries()) {
          const day = today - daysAgo;
          // A few minutes apart, just after the day started.
          const at = new Date(
            dayStart(day, clock).getTime() + (step * 12 + index + 1) * 60_000,
          );
          const elapsedDays = previous ? day - dayNumber(previous.at, clock) : 0;
          const outcome: Outcome = nextOutcomes(
            card,
            elapsedDays,
            settings,
            null,
          )[rating];
          const { interval } = outcome;
          const { dueAt } = dueAfter(interval, at, clock, 0);
          const memory = savedMemory(outcome.card.memory);
          const key = {
            studySessionId: session.id,
            flashcardId,
            questionSide: "front" as const,
          };
          await tx.orm.public.StudyAttempt.create({
            ...key,
            isCorrect: rating !== "again",
            rating,
            reviewStateBefore: card.state,
            reviewStateAfter: outcome.card.state,
            learningStepBefore: card.learningStep,
            learningStepAfter: outcome.card.learningStep,
            elapsedDays,
            previousScheduledDays: card.scheduledDays,
            scheduledDays: outcome.card.scheduledDays,
            scheduledIntervalSeconds:
              "seconds" in interval ? interval.seconds : null,
            previousReviewedAt: previous?.at ?? null,
            previousDueAt: previous?.dueAt ?? null,
            nextDueAt: dueAt,
            previousStability: card.memory?.stability ?? null,
            stability: memory.stability,
            previousDifficulty: card.memory?.difficulty ?? null,
            difficulty: memory.difficulty,
            responseTimeMs: 3200,
            answeredAt: at,
          });

          const counts = days.get(day) ?? { new: 0, review: 0 };
          if (card.state === "new") {
            counts.new += 1;
          } else if (card.state === "review") {
            counts.review += 1;
          }
          days.set(day, counts);

          card = { ...outcome.card, memory };
          previous = { at, dueAt };
          if (step === answers.length - 1) {
            await tx.orm.public.FsrsCard.create({
              ...key,
              state: outcome.card.state,
              learningStep: outcome.card.learningStep,
              ...memory,
              dueAt,
              lastReviewedAt: at,
              scheduledDays: outcome.card.scheduledDays,
              repetitions: answers.length,
              lapses: outcome.card.lapses,
            });
          }
        }
      }

      for (const [day, counts] of days) {
        await tx.orm.public.FsrsDay.create({
          studySessionId: session.id,
          dayStartsAt: dayStart(day, clock),
          newStudied: counts.new,
          reviewsStudied: counts.review,
        });
      }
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

    const pictureSet = await ensureStudySet(
      owner.id,
      "First words in pictures",
      "A public set with a drawing for every word.",
      true,
    );

    await ensureStudySetPin(reader.id, publicSet.id);

    const pictureCards = await ensureFlashcards(
      pictureSet.id,
      PICTURE_CARDS.map(({ image: _image, ...card }, position) => ({
        ...card,
        position,
      })),
    );
    for (const [index, { image }] of PICTURE_CARDS.entries()) {
      await ensureFrontImage(pictureCards[index]!.id, image);
    }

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

    // Ten answers, 48 seconds each: the last one ends the session.
    const [hello, goodMorning, thankYou] = publicCards.map(({ id }) => id) as [
      number,
      number,
      number,
    ];
    const known = (flashcardId: number) => ({ flashcardId, isCorrect: true });
    await ensureRounds(normalSession.id, normalStartedAt, [
      {
        game: "flashcards",
        answers: [
          known(hello),
          { flashcardId: goodMorning, isCorrect: false },
          known(thankYou),
        ],
      },
      {
        game: "multiple_choice",
        answers: [known(thankYou), known(hello), known(goodMorning)],
      },
      {
        game: "type_answer",
        answers: [known(goodMorning), known(thankYou), known(hello)],
      },
      { game: "flashcards", answers: [known(goodMorning)] },
    ]);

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

    // Two cards to review, one in learning and one in relearning; the other
    // four are still new.
    const [apple, house, sun, tree] = pictureCards.map(({ id }) => id) as [
      number,
      number,
      number,
      number,
    ];
    const learned = (daysAgo: number): { daysAgo: number; rating: Rating }[] => [
      { daysAgo, rating: "good" },
      { daysAgo, rating: "good" },
    ];
    await ensureActiveFsrsSession(owner, pictureSet.id, ownerPreset, [
      { flashcardId: apple, answers: learned(5) },
      {
        flashcardId: house,
        answers: [...learned(9), { daysAgo: 6, rating: "hard" }],
      },
      {
        flashcardId: sun,
        answers: [...learned(4), { daysAgo: 0, rating: "again" }],
      },
      { flashcardId: tree, answers: [{ daysAgo: 0, rating: "good" }] },
    ]);
  });
}

async function main() {
  try {
    await seed();
  } finally {
    await db.close();
  }
}

void main();
