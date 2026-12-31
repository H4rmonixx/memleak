import { GAMES, type Game } from "@/lib/study/games";

/** Answers to one item in one game that were all right or all wrong. */
export type AnswerCount = {
  flashcardId: number;
  game: Game;
  isCorrect: boolean;
  count: number;
};

export type GameStatistics = { game: Game; answers: number; correct: number };

export type HardItem = { flashcardId: number; answers: number; wrong: number };

const MAX_HARD_ITEMS = 5;

/** Games in their usual order, without those never played. */
export function summarizeGames(counts: readonly AnswerCount[]) {
  return (Object.keys(GAMES) as Game[])
    .map((game): GameStatistics => {
      const played = counts.filter((count) => count.game === game);
      return {
        game,
        answers: sum(played),
        correct: sum(played.filter(({ isCorrect }) => isCorrect)),
      };
    })
    .filter(({ answers }) => answers > 0);
}

/** Items with the most wrong answers; of equal ones, those rarely known. */
export function findHardItems(counts: readonly AnswerCount[]) {
  const items = new Map<number, HardItem>();
  for (const { flashcardId, isCorrect, count } of counts) {
    const item = items.get(flashcardId) ?? {
      flashcardId,
      answers: 0,
      wrong: 0,
    };
    item.answers += count;
    item.wrong += isCorrect ? 0 : count;
    items.set(flashcardId, item);
  }

  return [...items.values()]
    .filter(({ wrong }) => wrong > 0)
    .sort(
      (a, b) =>
        b.wrong - a.wrong ||
        a.answers - b.answers ||
        a.flashcardId - b.flashcardId,
    )
    .slice(0, MAX_HARD_ITEMS);
}

function sum(counts: readonly AnswerCount[]) {
  return counts.reduce((total, { count }) => total + count, 0);
}
