import type {
  FlashcardImage,
  FlashcardWithImages,
} from "@/components/dashboard/types";
import type { Rating } from "@/lib/study/fsrs/memory";
import type { QueueKind } from "@/lib/study/fsrs/queue";
import type { Side } from "@/lib/study/games";
import type { Verdict } from "@/lib/study/typed-answer";

export type StudyCard = FlashcardWithImages & { explanation: string | null };

/** The item to answer. Quizzes do not send the answer to the browser. */
export type GameQuestion = {
  flashcardId: number;
  /** The side shown as the question. */
  side: Side;
} & (
  | { game: "flashcards"; card: StudyCard }
  | {
      game: "multiple_choice" | "type_answer";
      text: string;
      image: FlashcardImage | null;
      /** Only in a multiple choice; fewer than two cannot be played. */
      choices: string[];
    }
);

/** A question in the normal mode. */
export type StudyQuestion = GameQuestion & { credit: number };

/** What is shown after an answer in a quiz. */
export type AnswerFeedback = {
  verdict: Verdict;
  /** Null for "Don’t know". */
  answer: string | null;
  /** The right answer; for a typo, the one closest to the typed one. */
  expected: string;
  explanation: string | null;
  /** The photo of the answer. */
  image: FlashcardImage | null;
  /** False for a wrong typed answer: the user decides if it was right. */
  isSaved: boolean;
};

/**
 * Why a session cannot be continued: its set was deleted or is not shared any
 * more (`unavailable`), or the session was canceled.
 */
export type SessionClosedReason = "unavailable" | "canceled";

export type NormalSessionState = {
  /**
   * - `empty`: the study set has no items
   * - `ready`: a round can be started
   * - `round`: a round is in progress
   * - `completed`: everything is learned and the session has ended
   */
  status: "empty" | "ready" | "round" | "completed";
  learnedCount: number;
  totalCount: number;
  /** The round in progress, or the last one. Null before the first round. */
  round: {
    id: number;
    number: number;
    answeredCount: number;
    knownCount: number;
    totalCount: number;
  } | null;
  /** The item to answer now; only during a round. */
  current: StudyQuestion | null;
};

/** A question in an FSRS session. */
export type FsrsQuestion = GameQuestion & {
  kind: QueueKind;
  /** Earlier answers; a rating is only saved if this has not changed. */
  repetitions: number;
  /** When the item comes back after each rating, e.g. "10m". */
  intervals: Record<Rating, string>;
  /** Forgotten many times. */
  isLeech: boolean;
};

export type FsrsCounts = { new: number; learning: number; review: number };

export type FsrsSessionState = {
  /**
   * - `empty`: the study set has no items
   * - `question`: there is something to answer
   * - `waiting`: only learning items are left, and it is too early for them
   * - `finished`: everything for today is done
   */
  status: "empty" | "question" | "waiting" | "finished";
  counts: FsrsCounts;
  /** Answers counted towards today’s limits. */
  studiedToday: number;
  current: FsrsQuestion | null;
  /** Seconds until the next learning item can be shown; only while waiting. */
  waitSeconds: number | null;
  /** What a higher limit for today would add; null if nothing. */
  extension: { new: number; review: number } | null;
  /** The answer that can be undone. */
  undoableAttemptId: number | null;
};
