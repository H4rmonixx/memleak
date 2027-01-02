import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import type { StudyMode } from "@/lib/study/modes";
import type { GameStatistics } from "@/lib/study/statistics";

export type DashboardStudySession = {
  id: number;
  linkCode: string;
  mode: StudyMode;
  startedAt: string;
  endedAt: string | null;
  cancelledAt: string | null;
  /** Items learned so far; null for modes without such progress. */
  learnedCount: number | null;
  /** Null for the normal mode. */
  fsrsSettings: FsrsSessionSettings | null;
};

export type DashboardFriend = {
  id: number;
  name: string | null;
};

type StudySetFlashcard = {
  id: number;
  front: string;
  back: string;
  position: number;
};

export type FlashcardImage = {
  id: number;
  side: "front" | "back";
  width: number;
  height: number;
};

export type FlashcardWithImages = StudySetFlashcard & {
  images: FlashcardImage[];
};

export type EditableFlashcard = FlashcardWithImages & {
  acceptedAnswers: readonly string[];
  wrongAnswers: readonly string[];
  explanation: string | null;
};

export type DashboardStudySet = {
  id: number;
  linkCode: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  ownership: "owned" | "shared" | "public";
  creatorName: string | null;
  permission: "read" | "edit" | null;
  isPinned: boolean;
  sharedWithUserIds: number[];
  flashcardCount: number;
  sessions: DashboardStudySession[];
};

/** Lists of study sets; "library" has all public sets of other users. */
export const STUDY_SET_COLLECTIONS = [
  "owned",
  "shared",
  "pinned",
  "library",
] as const;

export type StudySetCollection = (typeof STUDY_SET_COLLECTIONS)[number];

export type StudySetStatistics = {
  games: GameStatistics[];
  hardItems: {
    id: number;
    front: string;
    back: string;
    answers: number;
    wrong: number;
  }[];
};
