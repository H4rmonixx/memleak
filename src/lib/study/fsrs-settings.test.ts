import assert from "node:assert/strict";
import test from "node:test";
import { parseFsrsSessionSettings } from "./fsrs-settings";

function createFormData(overrides: Record<string, string> = {}) {
  const values = {
    desiredRetention: "0.92",
    learningStepsSeconds: "60, 600",
    relearningStepsSeconds: "300",
    maximumIntervalDays: "36500",
    newCardsPerDay: "20",
    maximumReviewsPerDay: "200",
    ...overrides,
  };
  const formData = new FormData();

  for (const [name, value] of Object.entries(values)) {
    formData.set(name, value);
  }

  return formData;
}

test("parses FSRS settings and comma-separated steps", () => {
  assert.deepEqual(parseFsrsSessionSettings(createFormData()), {
    desiredRetention: 0.92,
    learningStepsSeconds: [60, 600],
    relearningStepsSeconds: [300],
    maximumIntervalDays: 36500,
    newCardsPerDay: 20,
    maximumReviewsPerDay: 200,
  });
});

test("accepts empty learning steps and rejects invalid settings", () => {
  assert.deepEqual(
    parseFsrsSessionSettings(
      createFormData({
        learningStepsSeconds: "",
        relearningStepsSeconds: "",
      }),
    )?.learningStepsSeconds,
    [],
  );

  assert.equal(
    parseFsrsSessionSettings(createFormData({ desiredRetention: "1" })),
    null,
  );
  assert.equal(
    parseFsrsSessionSettings(createFormData({ learningStepsSeconds: "0" })),
    null,
  );
  assert.equal(
    parseFsrsSessionSettings(createFormData({ newCardsPerDay: "-1" })),
    null,
  );
});
