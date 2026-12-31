import assert from "node:assert/strict";
import { test } from "node:test";
import { findHardItems, summarizeGames, type AnswerCount } from "./statistics";

const count = (
  flashcardId: number,
  game: AnswerCount["game"],
  isCorrect: boolean,
  count: number,
): AnswerCount => ({ flashcardId, game, isCorrect, count });

const counts = [
  count(1, "type_answer", true, 4),
  count(1, "type_answer", false, 2),
  count(1, "flashcards", false, 1),
  count(2, "flashcards", true, 5),
  count(3, "flashcards", false, 3),
];

test("sums up answers in every played game", () => {
  assert.deepEqual(summarizeGames(counts), [
    { game: "flashcards", answers: 9, correct: 5 },
    { game: "type_answer", answers: 6, correct: 4 },
  ]);
  assert.deepEqual(summarizeGames([]), []);
});

test("lists the hardest items, never those without mistakes", () => {
  assert.deepEqual(findHardItems(counts), [
    // As many mistakes as item 1, but never known.
    { flashcardId: 3, answers: 3, wrong: 3 },
    { flashcardId: 1, answers: 7, wrong: 3 },
  ]);
  const many = Array.from({ length: 9 }, (_, id) =>
    count(id, "flashcards", false, id + 1),
  );
  assert.deepEqual(
    findHardItems(many).map(({ flashcardId }) => flashcardId),
    [8, 7, 6, 5, 4],
  );
});
