import type {
  FlashcardImage,
  FlashcardWithImages,
} from "@/components/dashboard/types";
import type { Side } from "@/lib/study/games";
import type { Verdict } from "@/lib/study/typed-answer";

export type StudyCard = FlashcardWithImages & { explanation: string | null };

/** The item to answer. Quizzes do not send the answer to the browser. */
export type StudyQuestion = {
  flashcardId: number;
  credit: number;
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
