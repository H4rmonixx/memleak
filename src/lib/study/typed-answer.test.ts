import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allowedTypos,
  checkTypedAnswer,
  markDifferences,
} from "./typed-answer";

function check(typed: string, answer: string, incorrect: string[] = []) {
  return checkTypedAnswer(typed, { correct: [answer], incorrect }).verdict;
}

test("ignores case, spaces and punctuation", () => {
  assert.equal(check("  good   MORNING ", "Good morning!"), "correct");
  assert.equal(check("well known", "well-known"), "correct");
  assert.equal(check("dont", "don’t"), "correct");
  assert.equal(check("no i co", "No, i co?"), "correct");
  assert.equal(check("?", "?"), "correct");
});

test("keeps signs that change the meaning", () => {
  assert.equal(check("C", "C#"), "wrong");
  assert.equal(check("35", "3.5"), "wrong");
  assert.equal(check("5", "-5"), "wrong");
  assert.equal(check("3.5", "3.5"), "correct");
});

test("allows more typos in longer words", () => {
  assert.deepEqual(
    ["cat", "ship", "address", "elephant"].map(allowedTypos),
    [0, 1, 1, 2],
  );
  assert.equal(check("cta", "cat"), "wrong");
  assert.equal(check("teh", "the"), "wrong");
  assert.equal(check("hosue", "house"), "typo");
  assert.equal(check("huose", "house"), "typo");
  assert.equal(check("houuse", "house"), "typo");
  assert.equal(check("hxxse", "house"), "wrong");
  assert.equal(check("elehpnat", "elephant"), "typo");
  assert.equal(check("elxxxant", "elephant"), "wrong");
});

test("counts typos in every word separately", () => {
  assert.equal(check("goood mornnig", "good morning"), "typo");
  assert.equal(check("on the tabel", "on the table"), "typo");
  assert.equal(check("in the table", "on the table"), "wrong");
  assert.equal(check("good", "good morning"), "wrong");
});

test("forgives a missing or an added space", () => {
  assert.equal(check("icecream", "ice cream"), "typo");
  assert.equal(check("foot ball", "football"), "typo");
  assert.equal(check("1 2", "12"), "wrong");
});

test("forgives missing accents, but not in other scripts", () => {
  assert.equal(check("zolty", "żółty"), "typo");
  assert.equal(check("strasse", "Straße"), "typo");
  assert.equal(check("cafe", "café"), "typo");
  assert.equal(check("か", "が"), "wrong");
  assert.equal(check("食べ物屋", "食べ物店"), "wrong");
  assert.equal(check("масква", "Москва"), "typo");
});

test("numbers and negations must be exact", () => {
  assert.equal(check("1945 rok", "1944 rok"), "wrong");
  assert.equal(check("can", "can't"), "wrong");
  assert.equal(check("won't", "want"), "wrong");
  assert.equal(check("cant", "can’t"), "correct");
});

test("an answer to another item is never a typo", () => {
  assert.equal(check("shop", "ship"), "typo");
  assert.equal(check("shop", "ship", ["shop"]), "wrong");
  assert.equal(check("Shop!", "ship", ["shop"]), "wrong");
  assert.equal(check("robie", "robić", ["robię"]), "wrong");
});

test("case matters when the author listed it as wrong", () => {
  assert.equal(check("Co", "CO", ["Co"]), "wrong");
  assert.equal(check("CO", "CO", ["Co"]), "correct");
  assert.equal(check("co", "CO", ["Co"]), "correct");
});

test("returns the right answer closest to the typed one", () => {
  const answers = { correct: ["car", "automobile"], incorrect: [] };
  assert.deepEqual(checkTypedAnswer("automobil", answers), {
    verdict: "typo",
    expected: "automobile",
  });
  assert.deepEqual(checkTypedAnswer("bike", answers), {
    verdict: "wrong",
    expected: "car",
  });
  assert.equal(checkTypedAnswer("  ", answers).verdict, "wrong");
});

test("marks the letters that differ", () => {
  const marked = (text: string, other: string) =>
    markDifferences(text, other)
      .map(({ text, isDifferent }) => (isDifferent ? `[${text}]` : text))
      .join("");
  assert.equal(marked("house", "hose"), "ho[u]se");
  assert.equal(marked("houuse", "house"), "hou[u]se");
  assert.equal(marked("Żółty", "zolty"), "[Żół]ty");
  assert.equal(marked("same", "Same"), "same");
});

test("an answer to another item is wrong even if only an accent differs", () => {
  const result = checkTypedAnswer("SAD", {
    correct: ["sąd"],
    incorrect: ["sad"],
  });
  assert.equal(result.verdict, "wrong");
});
