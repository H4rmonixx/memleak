import type { FlashcardWithImages } from "@/components/dashboard/types";

export type StudyCard = FlashcardWithImages & { explanation: string | null };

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
  current: { card: StudyCard; credit: number } | null;
};
