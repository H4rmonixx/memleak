export type DashboardStudySession = {
  id: number;
  mode: "normal" | "spaced_repetition";
  startedAt: string;
  endedAt: string | null;
  cancelledAt: string | null;
};

export type DashboardFriend = {
  id: number;
  name: string | null;
};

export type StudySetFlashcard = {
  id: number;
  front: string;
  back: string;
  position: number;
};

export type DashboardStudySet = {
  id: number;
  title: string;
  description: string | null;
  isPublic: boolean;
  ownership: "owned" | "shared" | "public";
  sharedBy: string | null;
  creatorName: string | null;
  permission: "read" | "edit" | null;
  isPinned: boolean;
  sharedWithUserIds: number[];
  flashcardCount: number;
  sessions: DashboardStudySession[];
};
