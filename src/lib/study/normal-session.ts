/**
 * Rules of the normal mode. They only need to know whether an answer was
 * correct, so flashcards and quizzes can share them.
 */

/** Credit an item needs to count as learned in a session. */
export const REQUIRED_CREDIT = 3;

export function isLearned(credit: number) {
  return credit >= REQUIRED_CREDIT;
}

/**
 * Each item is answered once in a round. An unknown one loses credit and comes
 * back in the next round.
 */
export function nextCredit(credit: number, isCorrect: boolean) {
  return isCorrect
    ? Math.min(credit + 1, REQUIRED_CREDIT)
    : Math.max(credit - 1, 0);
}

/** Returns a shuffled copy (Fisher–Yates). */
export function shuffle<Item>(
  items: readonly Item[],
  random: () => number = Math.random,
) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!];
  }
  return shuffled;
}
