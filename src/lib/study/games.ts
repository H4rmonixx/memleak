import { seededRandom } from "@/lib/study/random";

/**
 * Games decide how an item is answered; the study mode of a session decides
 * which items come back and when. The address is /study/<session>/<path>.
 */
export const GAMES = {
  flashcards: { label: "Flashcards", path: "flashcards" },
  multiple_choice: { label: "Multiple choice", path: "multiple-choice" },
  type_answer: { label: "Type the answer", path: "type-answer" },
} as const;

export type Game = keyof typeof GAMES;

export const DIRECTIONS = {
  forward: "Prompt → Answer",
  reverse: "Answer → Prompt",
  mixed: "Mixed",
} as const;

export type Direction = keyof typeof DIRECTIONS;

/** What is chosen when playing a session. */
export type Play = { game: Game; direction: Direction };

export type Side = "front" | "back";

export const SIDE_LABELS = { front: "Prompt", back: "Answer" } as const;

export function isGame(value: unknown): value is Game {
  return typeof value === "string" && Object.hasOwn(GAMES, value);
}

export function isDirection(value: unknown): value is Direction {
  return typeof value === "string" && Object.hasOwn(DIRECTIONS, value);
}

/** The side shown as the question; the same for an item during a round. */
export function questionSide(
  direction: Direction,
  roundId: number,
  flashcardId: number,
): Side {
  if (direction === "mixed") {
    const random = seededRandom(`side-${roundId}-${flashcardId}`);
    return random() < 0.5 ? "front" : "back";
  }
  return direction === "forward" ? "front" : "back";
}

export function otherSide(side: Side): Side {
  return side === "front" ? "back" : "front";
}
