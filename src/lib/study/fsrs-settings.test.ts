import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_FSRS_SESSION_SETTINGS,
  parseFsrsSessionSettings,
  readFsrsSettings,
} from "./fsrs-settings";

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

test("reads saved settings and replaces missing ones with the defaults", () => {
  for (const saved of [null, undefined, "text", {}]) {
    assert.deepEqual(readFsrsSettings(saved), DEFAULT_FSRS_SESSION_SETTINGS);
  }
  const parameters = Array.from({ length: 21 }, (_, index) => index);
  assert.deepEqual(
    readFsrsSettings({
      desiredRetention: 0.8,
      learningStepsSeconds: [],
      relearningStepsSeconds: "600",
      newCardsPerDay: 0,
      fsrsParameters: parameters,
    }),
    {
      ...DEFAULT_FSRS_SESSION_SETTINGS,
      desiredRetention: 0.8,
      learningStepsSeconds: [],
      newCardsPerDay: 0,
      parameters,
    },
  );
  // An incomplete list would give wrong intervals.
  assert.equal(
    readFsrsSettings({ fsrsParameters: [1, 2, 3] }).parameters,
    undefined,
  );
});
