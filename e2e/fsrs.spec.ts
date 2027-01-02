import type { Page } from "@playwright/test";
import {
  countFsrsRows,
  createSession,
  createStudySet,
  createUser,
  query,
  type TestUser,
} from "./database";
import { expect, expectNotFound, openPreview, signIn, test } from "./test";

test.use({ timezoneId: "Europe/Warsaw" });

const WORDS = ["cat", "dog", "fox", "owl"];

type Settings = {
  newCardsPerDay?: number;
  maximumReviewsPerDay?: number;
  learningStepsSeconds?: number[];
  fsrsParameters?: number[];
};

/** An FSRS session in UTC, with the default settings unless given. */
async function createFsrsSession(
  user: TestUser,
  items: string[],
  settings: Settings = {},
) {
  const studySet = await createStudySet(user, "Words", { items });
  const path = await createSession(user, studySet.id, "spaced_repetition");
  await query(
    `update study_sessions set fsrs_settings = $2, time_zone = 'UTC', day_rollover_hour = 4
     where link_code = $1`,
    [path.split("-").at(-1), settings],
  );
  return { studySet, path };
}

/** As if everything in the session had happened a number of days earlier. */
async function daysPass(user: TestUser, days: number) {
  const sessions =
    "study_session_id in (select id from study_sessions where user_id = $1)";
  const earlier = (column: string) =>
    `${column} = ${column} - $2::int * interval '1 day'`;
  await query(
    `update fsrs_cards set ${earlier("due_at")}, ${earlier("last_reviewed_at")} where ${sessions}`,
    [user.id, days],
  );
  await query(
    `update fsrs_days set ${earlier("day_starts_at")} where ${sessions}`,
    [user.id, days],
  );
  await query(
    `update study_attempts set ${earlier("answered_at")} where ${sessions}`,
    [user.id, days],
  );
}

type CardRow = {
  front: string;
  side: string;
  state: string;
  step: number | null;
  repetitions: number;
  lapses: number;
  stability: number;
  days: number;
};

function readCards(user: TestUser) {
  return query<CardRow>(
    `select f.front, c.question_side as side, c.state, c.learning_step as step,
       c.repetitions, c.lapses, c.stability, c.scheduled_days as days
     from fsrs_cards c
     join flashcards f on f.id = c.flashcard_id
     join study_sessions s on s.id = c.study_session_id
     where s.user_id = $1 order by f.position, c.question_side`,
    [user.id],
  );
}

function readDays(user: TestUser) {
  return query(
    `select d.new_studied as new, d.reviews_studied as reviews,
       d.extra_new as "extraNew", d.extra_reviews as "extraReviews"
     from fsrs_days d join study_sessions s on s.id = d.study_session_id
     where s.user_id = $1 order by d.day_starts_at`,
    [user.id],
  );
}

function readRatings(user: TestUser) {
  return query(
    `select f.front, a.rating, a.game, a.is_correct as correct
     from study_attempts a
     join flashcards f on f.id = a.flashcard_id
     join study_sessions s on s.id = a.study_session_id
     where s.user_id = $1 order by a.id`,
    [user.id],
  );
}

const main = (page: Page) => page.getByRole("main");
const question = (page: Page) => main(page).locator("p.text-3xl");
const showAnswer = (page: Page) =>
  main(page).getByRole("button", { name: "Show answer" }).last();
const ratings = (page: Page) =>
  main(page).getByRole("group", { name: "How well did you know it?" });
const ratingButton = (page: Page, rating: string) =>
  ratings(page).getByRole("button", { name: new RegExp(`^${rating}`) });
const undo = (page: Page) =>
  main(page).getByRole("button", { name: "Undo", exact: true });

async function expectCounts(
  page: Page,
  [newCount, learning, review]: [number, number, number],
) {
  await expect(
    main(page).getByRole("list", { name: "Left for today" }).getByRole("listitem"),
  ).toHaveText([
    `New ${newCount}`,
    `Learning ${learning}`,
    `Review ${review}`,
  ]);
}

/** Shows the answer of the given flashcard and rates it. */
async function rate(page: Page, front: string, rating: string) {
  await expect(question(page)).toHaveText(front);
  await showAnswer(page).click();
  // Buttons shown a moment ago ignore the second click of a double click.
  await ratingButton(page, rating).click();
  await expect(ratings(page)).toHaveCount(0);
}

test("starts from the dashboard, once for a set, and goes on the next days", async ({
  page,
  user,
}) => {
  await createStudySet(user, "Animals", { items: ["cat", "dog"] });
  await page.reload();
  const preview = await openPreview(page, "Animals");
  const startFsrs = async () => {
    await preview.getByRole("button", { name: "Start a new session" }).click();
    await preview.getByRole("menuitem", { name: "FSRS reviews" }).click();
  };
  // This user has no preset yet.
  await startFsrs();
  await page.getByRole("button", { name: "Start FSRS session" }).click();
  await expect(preview.getByText("FSRS session started.")).toBeVisible();
  await expect(
    preview.getByRole("list", { name: "Left for today" }).getByRole("listitem"),
  ).toHaveText(["New 2", "Learning 0", "Review 0"]);
  expect(
    await query(
      `select s.time_zone, s.day_rollover_hour, p.name from study_sessions s
       join study_presets p on p.id = s.study_preset_id where s.user_id = $1`,
      [user.id],
    ),
  ).toEqual([
    { time_zone: "Europe/Warsaw", day_rollover_hour: 4, name: "Default" },
  ]);

  await startFsrs();
  await expect(
    preview.getByText("This set already has an active FSRS session."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start FSRS session" }),
  ).toHaveCount(0);

  await preview.getByRole("button", { name: "Play" }).click();
  await expect(main(page).getByText("Flashcards (FSRS reviews)")).toBeVisible();
  await expectCounts(page, [2, 0, 0]);
  await rate(page, "cat", "Good");
  await rate(page, "dog", "Easy");
  // "cat" waits 10 minutes, but nothing else is left.
  await expectCounts(page, [0, 1, 0]);
  await rate(page, "cat", "Good");
  await expect(page.getByText("Done for today!")).toBeVisible();
  await expect(page.getByText("Studied today: 2 items")).toBeVisible();
  // Everything is planned for later days, so there is nothing to add.
  await expect(page.getByRole("button", { name: /more today/ })).toHaveCount(0);

  const [cat, dog] = await readCards(user);
  expect(cat).toMatchObject({ state: "review", step: null, repetitions: 2 });
  expect(cat!.stability).toBeCloseTo(2.3065, 4);
  expect(dog).toMatchObject({ state: "review", repetitions: 1 });
  expect(dog!.stability).toBeCloseTo(8.2956, 4);

  await daysPass(user, cat!.days);
  await page.reload();
  await expectCounts(page, [0, 0, 1]);
  await rate(page, "cat", "Again");
  await expectCounts(page, [0, 1, 0]);
  expect((await readCards(user))[0]).toMatchObject({
    state: "relearning",
    step: 0,
    lapses: 1,
  });
  await rate(page, "cat", "Good");
  await expect(page.getByText("Done for today!")).toBeVisible();
  expect(await readDays(user)).toEqual([
    { new: 2, reviews: 0, extraNew: 0, extraReviews: 0 },
    { new: 0, reviews: 1, extraNew: 0, extraReviews: 0 },
  ]);
});

test("buttons show when the card comes back, the same after a reload", async ({
  page,
  user,
}) => {
  const { path } = await createFsrsSession(user, WORDS);
  await page.goto(`${path}/flashcards`);
  await showAnswer(page).click();
  const labels = () => ratings(page).getByRole("button").allTextContents();
  const before = await labels();
  expect(before.slice(0, 3)).toEqual([
    "Again, next review in <1m",
    "Hard, next review in <6m",
    "Good, next review in <10m",
  ]);
  expect(before[3]).toMatch(/^Easy, next review in ([6-9]|10)d$/);

  await page.reload();
  await showAnswer(page).click();
  expect(await labels()).toEqual(before);
  // The saved interval is the one that was shown.
  await ratingButton(page, "Easy").click();
  await expect(question(page)).toHaveText("dog");
  const [card] = await readCards(user);
  expect(before[3]).toBe(`Easy, next review in ${card!.days}d`);
});

test("the daily limit can be extended, for today only", async ({
  page,
  user,
  context,
}) => {
  const items = Array.from({ length: 9 }, (_, index) => `word ${index}`);
  const { path } = await createFsrsSession(user, items, {
    newCardsPerDay: 2,
    maximumReviewsPerDay: 10,
  });
  await page.goto(`${path}/flashcards`);
  await expectCounts(page, [2, 0, 0]);
  await rate(page, "word 0", "Easy");
  await rate(page, "word 1", "Easy");

  await expect(page.getByText("You have reached today’s limit.")).toBeVisible();
  await page
    .getByRole("button", { name: "Study 2 new items more today" })
    .dblclick();
  // Two more, also after a double click.
  await expectCounts(page, [2, 0, 0]);
  expect(await readDays(user)).toEqual([
    { new: 2, reviews: 0, extraNew: 2, extraReviews: 10 },
  ]);
  await rate(page, "word 2", "Easy");
  await rate(page, "word 3", "Easy");

  // It can be pressed again, but not twice for the same portion.
  const other = await context.newPage();
  await other.goto(`${path}/flashcards`);
  await page.getByRole("button", { name: /more today/ }).click();
  await expectCounts(page, [2, 0, 0]);
  await other.getByRole("button", { name: /more today/ }).click();
  await expectCounts(other, [2, 0, 0]);
  await other.close();
  await rate(page, "word 4", "Easy");
  await expectCounts(page, [1, 0, 0]);

  await daysPass(user, 1);
  await page.reload();
  await expectCounts(page, [2, 0, 0]);
});

test("new cards use up the limit of reviews", async ({ page, user }) => {
  const { studySet, path } = await createFsrsSession(user, WORDS, {
    newCardsPerDay: 20,
    maximumReviewsPerDay: 3,
  });
  await query(
    `insert into fsrs_cards
       (study_session_id, flashcard_id, question_side, state, stability, difficulty,
        due_at, last_reviewed_at, scheduled_days, repetitions, lapses)
     select s.id, f.id, 'front', 'review', 5, 5,
       date_trunc('day', now()) - interval '44 hours', now() - interval '7 days', 5, 3, 7
     from study_sessions s join flashcards f on f.study_set_id = s.study_set_id
     where s.study_set_id = $1 and f.front in ('cat', 'dog')`,
    [studySet.id],
  );
  await page.goto(`${path}/flashcards`);
  await expectCounts(page, [1, 0, 2]);

  // Forgotten for the eighth time.
  while (!/cat|dog/.test((await question(page).textContent())!)) {
    await rate(page, "fox", "Easy");
  }
  const forgotten = (await question(page).textContent())!;
  await rate(page, forgotten, "Again");
  await expect(
    page.getByText(`You keep forgetting “${forgotten}”.`),
  ).toBeVisible();
  const card = (await readCards(user)).find(({ front }) => front === forgotten);
  expect(card).toMatchObject({ state: "relearning", lapses: 8 });
});

test("waits for a card that is still in learning", async ({ page, user }) => {
  const { path } = await createFsrsSession(user, ["cat"], {
    learningStepsSeconds: [60, 2400],
  });
  await page.goto(`${path}/flashcards`);
  await rate(page, "cat", "Good");
  await expect(page.getByText("Time for a break")).toBeVisible();
  await expect(page.getByText(/comes back in (2\d|30) minutes/)).toBeVisible();

  // Shown by itself, 20 minutes before its time.
  await query(
    `update fsrs_cards set due_at = now() + interval '20 minutes 3 seconds'
     where study_session_id in (select id from study_sessions where user_id = $1)`,
    [user.id],
  );
  await page.reload();
  await expect(page.getByText("comes back in 1 minute.")).toBeVisible();
  await expect(question(page)).toHaveText("cat", { timeout: 10_000 });
});

test("undo takes back a rating with its counters", async ({ page, user }) => {
  const { path } = await createFsrsSession(user, WORDS);
  await page.goto(`${path}/flashcards`);
  await expect(undo(page)).toHaveCount(0);
  await rate(page, "cat", "Easy");
  await rate(page, "dog", "Good");
  await expect(question(page)).toHaveText("fox");

  await undo(page).click();
  await expect(question(page)).toHaveText("dog");
  await expectCounts(page, [3, 0, 0]);
  // The keyboard does the same.
  await page.keyboard.press("Control+z");
  await expect(question(page)).toHaveText("cat");
  await expectCounts(page, [4, 0, 0]);
  await expect(undo(page)).toHaveCount(0);
  expect(await readCards(user)).toEqual([]);
  expect(await readRatings(user)).toEqual([]);
  expect(await readDays(user)).toEqual([
    { new: 0, reviews: 0, extraNew: 0, extraReviews: 0 },
  ]);

  // A learned card gets exactly its previous state.
  await rate(page, "cat", "Easy");
  const before = (await readCards(user))[0]!;
  await daysPass(user, before.days);
  await page.reload();
  while ((await question(page).textContent()) !== "cat") {
    await rate(page, (await question(page).textContent())!, "Easy");
  }
  await rate(page, "cat", "Again");
  const cat = async () =>
    (await readCards(user)).find(({ front }) => front === "cat");
  expect(await cat()).toMatchObject({ state: "relearning", lapses: 1 });
  await undo(page).click();
  await expect(question(page)).toHaveText("cat");
  expect(await cat()).toEqual(before);

  // Answers of earlier days stay.
  await daysPass(user, 1);
  await page.reload();
  await expect(question(page)).toBeVisible();
  await expect(undo(page)).toHaveCount(0);
});

test("one answer is saved once, also from two tabs", async ({
  page,
  user,
  context,
}) => {
  const { path } = await createFsrsSession(user, WORDS);
  const other = await context.newPage();
  await Promise.all([
    page.goto(`${path}/flashcards`),
    other.goto(`${path}/flashcards`),
  ]);
  await showAnswer(other).click();

  await showAnswer(page).dblclick();
  await expect(ratings(page)).toBeVisible();
  await ratingButton(page, "Easy").dblclick();
  await expect(question(page)).toHaveText("dog");
  await page.waitForTimeout(300);
  expect(await readRatings(user)).toHaveLength(1);

  // The other tab still shows the first card: nothing changes, only the card.
  await ratingButton(other, "Again").click();
  await expect(question(other)).toHaveText("dog");
  expect(await readRatings(user)).toEqual([
    { front: "cat", rating: "easy", game: "flashcards", correct: true },
  ]);
});

test("multiple choice suggests a rating, which can be changed", async ({
  page,
  user,
}) => {
  const { path } = await createFsrsSession(user, WORDS);
  await page.goto(`${path}/multiple-choice`);
  const answers = main(page).getByRole("list", { name: "Answers" });
  const choose = (text: string) =>
    answers.getByRole("button").filter({ hasText: text }).click();

  await expect(question(page)).toHaveText("cat");
  await choose("cat answer");
  await expect(ratings(page)).toBeVisible();
  // Nothing is saved before the rating.
  expect(await readRatings(user)).toEqual([]);
  await page.waitForTimeout(350);
  await page.keyboard.press("Space");

  await expect(question(page)).toHaveText("dog");
  await expect(ratings(page)).toHaveCount(0);
  await choose("cat answer");
  await expect(ratings(page)).toBeVisible();
  await page.waitForTimeout(350);
  await page.keyboard.press("Enter");

  await expect(question(page)).toHaveText("fox");
  await main(page).getByRole("button", { name: "Don’t know" }).click();
  // Keys 1–4 now choose the rating.
  await expect(ratings(page)).toBeVisible();
  await page.waitForTimeout(350);
  await page.keyboard.press("2");

  await expect(question(page)).toHaveText("owl");
  expect(await readRatings(user)).toEqual([
    { front: "cat", rating: "good", game: "multiple_choice", correct: true },
    { front: "dog", rating: "again", game: "multiple_choice", correct: false },
    { front: "fox", rating: "hard", game: "multiple_choice", correct: true },
  ]);
});

test("typing works in both directions, learned separately", async ({
  page,
  user,
}) => {
  const { path } = await createFsrsSession(user, ["cat"]);
  await page.goto(`${path}/type-answer`);
  const input = main(page).getByRole("textbox");
  await input.fill("cat answer");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Correct!")).toBeVisible();
  // A held or repeated Enter does not rate at once.
  await page.keyboard.press("Enter");
  await expect(ratings(page)).toBeVisible();
  await ratingButton(page, "Easy").click();
  await expect(page.getByText("Done for today!")).toBeVisible();

  await page.goto(`${path}/type-answer?direction=reverse`);
  await expect(question(page)).toHaveText("cat answer");
  await expectCounts(page, [1, 0, 0]);
  await input.fill("something else");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Not quite")).toBeVisible();
  await ratingButton(page, "Again").click();
  await expect(ratings(page)).toHaveCount(0);
  await expectCounts(page, [0, 1, 0]);
  expect(await readCards(user)).toMatchObject([
    { side: "back", state: "learning", repetitions: 1 },
    { side: "front", state: "review", repetitions: 1 },
  ]);

  await page.goto(`${path}/flashcards?direction=mixed`);
  await expectCounts(page, [0, 1, 0]);
});

test("canceling deletes the progress of this session only", async ({
  page,
  user,
}) => {
  const { studySet, path } = await createFsrsSession(user, WORDS);
  const otherSet = await createStudySet(user, "Other", { items: ["sun"] });
  const otherPath = await createSession(user, otherSet.id, "spaced_repetition");
  await page.goto(`${otherPath}/flashcards`);
  await rate(page, "sun", "Easy");
  await expect(page.getByText("Done for today!")).toBeVisible();
  await page.goto(`${path}/flashcards`);
  await rate(page, "cat", "Good");
  await expect(question(page)).toHaveText("dog");
  expect(await countFsrsRows(user)).toEqual({ cards: 2, days: 2 });

  await page.goto("/dashboard");
  const preview = await openPreview(page, "Words");
  await preview.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByText("All FSRS progress of this session will be deleted"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(preview.getByText("No active study sessions.")).toBeVisible();

  expect(await countFsrsRows(user)).toEqual({ cards: 1, days: 1 });
  expect((await readCards(user))[0]!.front).toBe("sun");
  // The answers stay in the history.
  expect(await readRatings(user)).toHaveLength(2);
  await expectNotFound(page, `${path}/flashcards`);

  const next = await createSession(user, studySet.id, "spaced_repetition");
  await page.goto(`${next}/flashcards`);
  await expectCounts(page, [4, 0, 0]);
});

test("settings can be changed and the progress stays", async ({
  page,
  user,
}) => {
  const parameters = Array.from({ length: 21 }, () => 0.5);
  const { path } = await createFsrsSession(user, WORDS, {
    newCardsPerDay: 2,
    fsrsParameters: parameters,
  });
  await page.goto(`${path}/flashcards`);
  await rate(page, "cat", "Easy");
  await expect(question(page)).toHaveText("dog");
  const cards = await readCards(user);
  const days = await readDays(user);

  await page.goto("/dashboard");
  const preview = await openPreview(page, "Words");
  const counts = preview
    .getByRole("list", { name: "Left for today" })
    .getByRole("listitem");
  await expect(counts.first()).toHaveText("New 1");
  await preview.getByRole("button", { name: "Settings" }).click();
  const form = page.getByRole("dialog", { name: "FSRS session settings" });
  const limit = form.getByLabel("New cards per day");
  const steps = form.getByLabel("Learning steps (seconds", { exact: false }).first();
  await expect(limit).toHaveValue("2");

  // A mistake does not clear the other fields.
  await limit.fill("3");
  await steps.fill("ten minutes");
  await form.getByRole("button", { name: "Save settings" }).click();
  await expect(form.getByText("Invalid FSRS settings.")).toBeVisible();
  await expect(limit).toHaveValue("3");
  await expect(steps).toHaveValue("ten minutes");

  await steps.fill("120");
  await form.getByRole("button", { name: "Save settings" }).click();
  await expect(form).toBeHidden();
  await expect(preview.getByText("Settings saved.")).toBeVisible();
  // One of the three was studied before the change.
  await expect(counts.first()).toHaveText("New 2");
  expect(await readCards(user)).toEqual(cards);
  expect(await readDays(user)).toEqual(days);
  const [saved] = await query(
    "select fsrs_settings as settings from study_sessions where user_id = $1",
    [user.id],
  );
  expect(saved).toMatchObject({
    settings: {
      newCardsPerDay: 3,
      learningStepsSeconds: [120],
      fsrsParameters: parameters,
    },
  });

  await preview.getByRole("button", { name: "Settings" }).click();
  await expect(limit).toHaveValue("3");
  await form.getByRole("button", { name: "Cancel" }).click();
  await preview.getByRole("button", { name: "Play" }).click();
  await showAnswer(page).click();
  await expect(ratingButton(page, "Again")).toContainText("<2m");
});

test("settings of another person’s or a canceled session cannot be changed", async ({
  page,
  user,
}) => {
  const stranger = await createUser("Stranger");
  const other = await createFsrsSession(stranger, WORDS, { newCardsPerDay: 7 });
  const { studySet } = await createFsrsSession(user, WORDS);
  const [foreign] = await query<{ id: number }>(
    "select id from study_sessions where study_set_id = $1",
    [other.studySet.id],
  );
  await page.goto("/dashboard");
  const preview = await openPreview(page, "Words");
  await preview.getByRole("button", { name: "Settings" }).click();
  const form = page.getByRole("dialog", { name: "FSRS session settings" });
  const save = form.getByRole("button", { name: "Save settings" });
  const sessionId = form.locator('input[name="sessionId"]');
  const own = await sessionId.inputValue();

  await sessionId.evaluate((input: HTMLInputElement, id) => (input.value = id), String(foreign!.id));
  await save.click();
  await expect(form.getByText("Active study session not found.")).toBeVisible();
  expect(
    await query(
      "select fsrs_settings as settings from study_sessions where id = $1",
      [foreign!.id],
    ),
  ).toEqual([{ settings: { newCardsPerDay: 7 } }]);

  await sessionId.evaluate((input: HTMLInputElement, id) => (input.value = id), own);
  await query(
    `update study_sessions set ended_at = now(), cancelled_at = now()
     where study_set_id = $1`,
    [studySet.id],
  );
  await save.click();
  await expect(save).toBeEnabled();
  await expect(form.getByText("Active study session not found.")).toBeVisible();
  const [canceled] = await query(
    "select fsrs_settings as settings from study_sessions where study_set_id = $1",
    [studySet.id],
  );
  expect(canceled).toEqual({ settings: {} });
});

test("the database allows one active session of a set", async ({ user }) => {
  const studySet = await createStudySet(user, "Words", { items: WORDS });
  await createSession(user, studySet.id, "spaced_repetition");
  await expect(
    createSession(user, studySet.id, "spaced_repetition"),
  ).rejects.toThrow(/study_sessions_active_fsrs/);
  // The normal mode has no such limit.
  await createSession(user, studySet.id);
  await createSession(user, studySet.id);
});

test("changes of the set and of the session while studying", async ({
  page,
  user,
}) => {
  const { studySet, path } = await createFsrsSession(user, WORDS);
  await page.goto(`${path}/flashcards`);
  await expect(question(page)).toHaveText("cat");
  await query(
    "delete from flashcards where study_set_id = $1 and front = 'cat'",
    [studySet.id],
  );
  await showAnswer(page).click();
  await ratingButton(page, "Good").click();
  await expect(question(page)).toHaveText("dog");
  expect(await readRatings(user)).toEqual([]);

  // A new item joins the session by itself.
  await query(
    `insert into flashcards (study_set_id, front, back, position)
     values ($1, 'yak', 'yak answer', 9)`,
    [studySet.id],
  );
  await rate(page, "dog", "Easy");
  await expectCounts(page, [3, 0, 0]);

  await query(
    `update study_sessions set ended_at = now(), cancelled_at = now()
     where study_set_id = $1`,
    [studySet.id],
  );
  await showAnswer(page).click();
  await ratingButton(page, "Good").click();
  await expect(page.getByText("This session was canceled")).toBeVisible();
  expect(await readRatings(user)).toHaveLength(1);
});

test("an empty set and a set with one answer", async ({ page, user }) => {
  const { studySet, path } = await createFsrsSession(user, ["cat"]);
  await page.goto(`${path}/multiple-choice`);
  await expect(page.getByText("Not enough answers to choose from")).toBeVisible();
  await page.getByRole("link", { name: "Continue with flashcards" }).click();
  await expect(question(page)).toHaveText("cat");

  await query("delete from flashcards where study_set_id = $1", [studySet.id]);
  await page.reload();
  await expect(question(page)).toHaveCount(0);
  await expect(
    main(page).getByRole("link", { name: "Back to dashboard" }),
  ).toBeVisible();
});

test("other people cannot open the session or its counts", async ({
  page,
  user,
  browser,
}) => {
  const { studySet, path } = await createFsrsSession(user, WORDS);
  const [session] = await query<{ id: number }>(
    "select id from study_sessions where study_set_id = $1",
    [studySet.id],
  );
  // Everyone can see the set itself.
  await query("update study_sets set is_public = true where id = $1", [
    studySet.id,
  ]);
  const counts = `/api/study-sessions/${session!.id}/counts`;
  expect((await page.request.get(counts)).status()).toBe(200);

  const stranger = await createUser("Stranger");
  const context = await browser.newContext();
  const strangerPage = await context.newPage();
  expect((await strangerPage.request.get(counts)).status()).toBe(401);
  await signIn(strangerPage, stranger);
  expect((await strangerPage.request.get(counts)).status()).toBe(404);
  await expectNotFound(strangerPage, `${path}/flashcards`);
  await context.close();
});
