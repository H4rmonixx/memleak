import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { RATINGS, savedMemory, type Rating } from "./memory";
import {
  isLeechAt,
  NEW_CARD,
  nextOutcomes,
  type Card,
  type SchedulerSettings,
} from "./scheduler";

const SETTINGS: SchedulerSettings = {
  desiredRetention: 0.9,
  learningStepsSeconds: [60, 600],
  relearningStepsSeconds: [600],
  maximumIntervalDays: 36500,
};

/**
 * Random reviews answered by Anki 26.11 with its random spread turned off.
 * An outcome is the state, seconds of the step, days, stability, difficulty.
 */
type AnkiCard = {
  settings: SchedulerSettings;
  reviews: {
    elapsedDays: number;
    rating: Rating;
    outcomes: [string, number | null, number | null, number, number][];
  }[];
};

const ankiCards: AnkiCard[] = JSON.parse(
  readFileSync(new URL("./anki-reviews.json", import.meta.url), "utf8"),
);

test("schedules every answer like Anki", () => {
  const states = new Set<string>();
  for (const { settings, reviews } of ankiCards) {
    let card: Card = NEW_CARD;
    for (const [index, review] of reviews.entries()) {
      const outcomes = nextOutcomes(card, review.elapsedDays, settings, null);
      for (const [ratingIndex, rating] of RATINGS.entries()) {
        const [state, seconds, days, stability, difficulty] =
          review.outcomes[ratingIndex]!;
        const ours = outcomes[rating];
        const label = `${JSON.stringify(settings)}, review ${index}, ${rating}`;
        states.add(`${card.state} ${rating} ${state}`);

        assert.equal(ours.card.state, state, label);
        // Anki counts with less precise numbers, so the last digit can differ.
        assert.ok(
          Math.abs(ours.card.memory.stability - stability) <=
            0.0002 + stability * 0.001,
          `${label}: stability ${ours.card.memory.stability}, ${stability}`,
        );
        assert.ok(
          Math.abs(ours.card.memory.difficulty - difficulty) <= 0.003,
          `${label}: difficulty ${ours.card.memory.difficulty}, ${difficulty}`,
        );
        if (seconds !== null) {
          assert.ok("seconds" in ours.interval, label);
          assert.ok(Math.abs(ours.interval.seconds - seconds) <= 2, label);
        } else {
          assert.deepEqual(ours.interval, { days }, label);
        }
      }
      const { card: next } = outcomes[review.rating];
      card = { ...next, memory: savedMemory(next.memory) };
    }
  }
  // Make sure the recorded reviews cover the important changes.
  for (const change of [
    "new again learning",
    "new easy review",
    "learning good review",
    "review again relearning",
    "review hard review",
    "relearning good review",
  ]) {
    assert.ok(states.has(change), change);
  }
});

function inReview(overrides: Partial<Card> = {}): Card {
  return {
    state: "review",
    learningStep: null,
    memory: { stability: 10, difficulty: 5 },
    scheduledDays: 10,
    lapses: 0,
    ...overrides,
  };
}

test("only forgetting in the review state counts as a lapse", () => {
  assert.equal(
    nextOutcomes(inReview(), 10, SETTINGS, null).again.card.lapses,
    1,
  );
  const relearning = inReview({ state: "relearning", learningStep: 0 });
  for (const rating of RATINGS) {
    const { card } = nextOutcomes(relearning, 0, SETTINGS, null)[rating];
    assert.equal(card.lapses, 0);
  }
});

test("a card becomes a leech at 8 lapses and then after every 4", () => {
  const leeches = Array.from({ length: 21 }, (_, lapses) => lapses).filter(
    isLeechAt,
  );
  assert.deepEqual(leeches, [8, 12, 16, 20]);
  const outcomes = nextOutcomes(inReview({ lapses: 7 }), 10, SETTINGS, null);
  assert.equal(outcomes.again.isLeech, true);
  assert.equal(outcomes.good.isLeech, false);
});

test("better answers give longer intervals, up to the maximum", () => {
  const days = (maximumIntervalDays: number) => {
    const outcomes = nextOutcomes(
      inReview(),
      10,
      { ...SETTINGS, maximumIntervalDays },
      { random: 0.5, due: { cards: new Map(), otherSideDays: [] } },
    );
    return [outcomes.hard, outcomes.good, outcomes.easy].map(
      ({ card }) => card.scheduledDays,
    );
  };
  const [hard, good, easy] = days(36500);
  assert.ok(hard! < good! && good! < easy!);
  assert.deepEqual(days(7), [7, 7, 7]);
});

test("a removed step does not break a card that was on it", () => {
  const card: Card = { ...inReview(), state: "learning", learningStep: 5 };
  const outcomes = nextOutcomes(card, 0, SETTINGS, null);
  assert.equal(outcomes.good.card.state, "review");
  assert.deepEqual(outcomes.hard.interval, { seconds: 600 });
});
