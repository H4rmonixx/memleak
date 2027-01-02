/** Decides which items come back and when; the games are in games.ts. */
export const STUDY_MODES = {
  normal: "Normal mode",
  spaced_repetition: "FSRS reviews",
} as const;

export type StudyMode = keyof typeof STUDY_MODES;
