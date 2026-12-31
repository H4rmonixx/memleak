import { otherSide, type Side } from "@/lib/study/games";
import { shuffle } from "@/lib/study/normal-session";
import { seededRandom } from "@/lib/study/random";
import { normalizeAnswer } from "@/lib/study/typed-answer";

export const MAX_CHOICES = 4;

type SetItem = { id: number; front: string; back: string };

export type QuizItem = SetItem & {
  acceptedAnswers: readonly string[];
  wrongAnswers: readonly string[];
};

export type AnswerKey = {
  /** Right answers, the main one first. */
  correct: string[];
  /** Wrong answers written by the author. */
  wrong: string[];
  /** Answers to the other items of the set. */
  others: string[];
};

/**
 * The right and wrong answers when the given side is the question. Items with
 * the same question share their right answers: nobody can tell them apart.
 */
export function buildAnswerKey(
  item: QuizItem,
  question: Side,
  setItems: readonly SetItem[],
): AnswerKey {
  const answer = otherSide(question);
  const questionText = normalizeAnswer(item[question]);
  const correct = [item[answer]];
  const others: string[] = [];

  // The author's lists are about the back side.
  if (question === "front") {
    correct.push(...item.acceptedAnswers);
  }
  for (const other of setItems) {
    if (other.id !== item.id) {
      const isSameQuestion = normalizeAnswer(other[question]) === questionText;
      (isSameQuestion ? correct : others).push(other[answer]);
    }
  }

  const correctTexts = new Set(correct.map(normalizeAnswer));
  return {
    correct,
    wrong: question === "front" ? [...item.wrongAnswers] : [],
    others: others.filter((text) => !correctTexts.has(normalizeAnswer(text))),
  };
}

/**
 * The right answer and up to three wrong ones: first the author's, then
 * answers to other items. The same seed gives the same choices.
 */
export function buildChoices(key: AnswerKey, seed: string) {
  const random = seededRandom(seed);
  const choices = [key.correct[0]!];
  // Case can matter in the author's answers, so only the same text repeats.
  const wrong = key.wrong.filter((text) => !key.correct.includes(text));
  const used = new Set(choices.map(normalizeAnswer));

  for (const text of shuffle([...new Set(wrong)], random)) {
    if (choices.length < MAX_CHOICES) {
      choices.push(text);
      used.add(normalizeAnswer(text));
    }
  }
  for (const text of shuffle(key.others, random)) {
    const normalized = normalizeAnswer(text);
    if (choices.length < MAX_CHOICES && !used.has(normalized)) {
      choices.push(text);
      used.add(normalized);
    }
  }
  return shuffle(choices, random);
}
