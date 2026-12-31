import assert from "node:assert/strict";
import { test } from "node:test";
import { questionSide } from "./games";
import { buildAnswerKey, buildChoices, type QuizItem } from "./question";

const item: QuizItem = {
  id: 1,
  front: "car",
  back: "samochód",
  acceptedAnswers: ["auto"],
  wrongAnswers: ["rower"],
};
const others = [
  { id: 2, front: "house", back: "dom" },
  { id: 3, front: "cat", back: "kot" },
  { id: 4, front: "dog", back: "pies" },
  { id: 5, front: "hound", back: "Pies" },
  { id: 6, front: "Car", back: "wóz" },
  { id: 7, front: "motorcar", back: "auto" },
];
const setItems = [item, ...others];

test("separates right answers from answers to other items", () => {
  assert.deepEqual(buildAnswerKey(item, "front", setItems), {
    // "Car" asks the same question.
    correct: ["samochód", "auto", "wóz"],
    wrong: ["rower"],
    others: ["dom", "kot", "pies", "Pies"],
  });
});

test("the author's lists do not apply in the other direction", () => {
  const key = buildAnswerKey(
    { ...others[2]!, acceptedAnswers: ["psina"], wrongAnswers: ["wilk"] },
    "back",
    setItems,
  );
  assert.deepEqual(key.correct, ["dog", "hound"]);
  assert.deepEqual(key.wrong, []);
  assert.ok(!key.others.includes("hound"));
});

test("offers four different choices, the author's first", () => {
  const key = buildAnswerKey(item, "front", setItems);
  for (let seed = 0; seed < 50; seed += 1) {
    const choices = buildChoices(key, String(seed));
    assert.equal(choices.length, 4);
    assert.ok(choices.includes("samochód"));
    assert.ok(choices.includes("rower"));
    assert.ok(!choices.includes("auto"));
    assert.ok(!choices.includes("wóz"));
    const texts = choices.map((choice) => choice.toLowerCase());
    assert.equal(new Set(texts).size, 4);
  }
});

test("a seed always gives the same choices, in a random order", () => {
  const key = buildAnswerKey(item, "front", setItems);
  assert.deepEqual(buildChoices(key, "7-1"), buildChoices(key, "7-1"));

  const places = [0, 0, 0, 0];
  for (let round = 0; round < 400; round += 1) {
    places[buildChoices(key, `${round}-1`).indexOf("samochód")]! += 1;
  }
  assert.ok(Math.min(...places) > 60, `places: ${places}`);
});

test("small sets give fewer choices", () => {
  const plain = { ...item, wrongAnswers: [] };
  const choices = (items: typeof others) =>
    buildChoices(buildAnswerKey(plain, "front", items), "1").length;
  assert.equal(choices([plain, others[0]!]), 2);
  assert.equal(choices([plain]), 1);
});

test("the mixed direction uses both sides and stays the same in a round", () => {
  const sides = Array.from({ length: 200 }, (_, id) =>
    questionSide("mixed", 5, id),
  );
  const fronts = sides.filter((side) => side === "front").length;
  assert.ok(fronts > 70 && fronts < 130, `fronts: ${fronts}`);
  assert.equal(questionSide("mixed", 5, 3), sides[3]);
  assert.equal(questionSide("forward", 5, 3), "front");
  assert.equal(questionSide("reverse", 5, 3), "back");
});
