export type FsrsSessionSettings = {
  desiredRetention: number;
  learningStepsSeconds: readonly number[];
  relearningStepsSeconds: readonly number[];
  maximumIntervalDays: number;
  newCardsPerDay: number;
  maximumReviewsPerDay: number;
};

export const DEFAULT_FSRS_SESSION_SETTINGS: FsrsSessionSettings = {
  desiredRetention: 0.9,
  learningStepsSeconds: [60, 600],
  relearningStepsSeconds: [600],
  maximumIntervalDays: 36500,
  newCardsPerDay: 20,
  maximumReviewsPerDay: 200,
};

/** Reads the copy of the settings saved with a session. */
export function readFsrsSettings(
  saved: unknown,
): FsrsSessionSettings & { parameters?: readonly number[] } {
  const values: Record<string, unknown> =
    saved !== null && typeof saved === "object" ? { ...saved } : {};
  const defaults = DEFAULT_FSRS_SESSION_SETTINGS;
  const number = (value: unknown, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const numbers = (value: unknown): value is number[] =>
    Array.isArray(value) &&
    value.every((item) => typeof item === "number" && Number.isFinite(item));
  const {
    learningStepsSeconds,
    relearningStepsSeconds,
    fsrsParameters,
  } = values;

  return {
    desiredRetention: number(
      values["desiredRetention"],
      defaults.desiredRetention,
    ),
    learningStepsSeconds: numbers(learningStepsSeconds)
      ? learningStepsSeconds
      : defaults.learningStepsSeconds,
    relearningStepsSeconds: numbers(relearningStepsSeconds)
      ? relearningStepsSeconds
      : defaults.relearningStepsSeconds,
    maximumIntervalDays: number(
      values["maximumIntervalDays"],
      defaults.maximumIntervalDays,
    ),
    newCardsPerDay: number(values["newCardsPerDay"], defaults.newCardsPerDay),
    maximumReviewsPerDay: number(
      values["maximumReviewsPerDay"],
      defaults.maximumReviewsPerDay,
    ),
    // Without its own parameters, a session uses the default ones.
    ...(numbers(fsrsParameters) &&
      fsrsParameters.length === 21 && { parameters: fsrsParameters }),
  };
}

export function parseFsrsSessionSettings(
  formData: FormData,
): FsrsSessionSettings | null {
  const desiredRetention = parseNumber(formData, "desiredRetention");
  const learningStepsSeconds = parseSteps(formData, "learningStepsSeconds");
  const relearningStepsSeconds = parseSteps(
    formData,
    "relearningStepsSeconds",
  );
  const maximumIntervalDays = parseInteger(
    formData,
    "maximumIntervalDays",
    1,
    36500,
  );
  const newCardsPerDay = parseInteger(formData, "newCardsPerDay", 0, 10000);
  const maximumReviewsPerDay = parseInteger(
    formData,
    "maximumReviewsPerDay",
    0,
    10000,
  );

  if (
    desiredRetention === null ||
    desiredRetention < 0.01 ||
    desiredRetention > 0.99 ||
    learningStepsSeconds === null ||
    relearningStepsSeconds === null ||
    maximumIntervalDays === null ||
    newCardsPerDay === null ||
    maximumReviewsPerDay === null
  ) {
    return null;
  }

  return {
    desiredRetention,
    learningStepsSeconds,
    relearningStepsSeconds,
    maximumIntervalDays,
    newCardsPerDay,
    maximumReviewsPerDay,
  };
}

function parseNumber(formData: FormData, name: string): number | null {
  const value = formData.get(name);
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseInteger(
  formData: FormData,
  name: string,
  minimum: number,
  maximum: number,
): number | null {
  const number = parseNumber(formData, name);
  return number !== null &&
    Number.isSafeInteger(number) &&
    number >= minimum &&
    number <= maximum
    ? number
    : null;
}

function parseSteps(formData: FormData, name: string): number[] | null {
  const value = formData.get(name);
  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return [];
  }

  const parts = trimmedValue.split(",");
  if (parts.length > 10) {
    return null;
  }

  const steps = parts.map((part) => {
    const step = Number(part.trim());
    return Number.isSafeInteger(step) && step >= 1 && step <= 86400
      ? step
      : null;
  });

  if (steps.some((step) => step === null)) {
    return null;
  }

  return steps.filter((step): step is number => step !== null);
}
