import assert from "node:assert/strict";
import test from "node:test";
import { parseFlashcardContent } from "./study-set-validation";

function parse(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries({
    front: "car",
    back: "samochód",
    ...fields,
  })) {
    formData.set(name, value);
  }
  return parseFlashcardContent(formData);
}

test("the extra fields are optional", () => {
  assert.deepEqual(parse({}).value, {
    front: "car",
    back: "samochód",
    acceptedAnswers: [],
    wrongAnswers: [],
    explanation: null,
  });
});

test("reads one answer per line and skips empty and repeated ones", () => {
  const { value } = parse({
    acceptedAnswers: " auto \r\n\r\nauto\nsamochód\nwóz",
    wrongAnswers: "rower\r\npociąg",
    explanation: " Line 1\r\nLine 2 ",
  });
  assert.deepEqual(value?.acceptedAnswers, ["auto", "wóz"]);
  assert.deepEqual(value?.wrongAnswers, ["rower", "pociąg"]);
  assert.equal(value?.explanation, "Line 1\nLine 2");
});

test("rejects conflicting, too many and too long values", () => {
  const eleven = Array.from({ length: 11 }, (_, index) => index).join("\n");

  assert.match(parse({ wrongAnswers: "samochód" }).error ?? "", /both/);
  assert.match(
    parse({ acceptedAnswers: "auto", wrongAnswers: "auto" }).error ?? "",
    /both/,
  );
  assert.match(parse({ wrongAnswers: eleven }).error ?? "", /up to 10/);
  assert.match(
    parse({ acceptedAnswers: "a".repeat(501) }).error ?? "",
    /500 characters/,
  );
  assert.match(parse({ explanation: "a".repeat(1001) }).error ?? "", /1000/);
  assert.equal(parse({ back: "CO", wrongAnswers: "Co" }).error, null);
});
