import type { Page } from "@playwright/test";
import {
  createSession,
  createStudySet,
  createUser,
  query,
  type TestItem,
  type TestUser,
} from "./database";
import { expect, openPreview, test } from "./test";

const WORDS = {
  house: "dom",
  elephant: "słoń afrykański",
  yellow: "żółty",
  car: "samochód",
};
type Word = keyof typeof WORDS;

const ITEMS = Object.entries(WORDS).map(([front, back]) => ({ front, back }));

async function createWords(user: TestUser, items: TestItem[] = ITEMS) {
  const studySet = await createStudySet(user, "Words", { items });
  return { studySet, session: await createSession(user, studySet.id) };
}

async function startRound(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole("main").getByRole("button", { name: /Start (next )?round/ }).click();
}

/** The question, one of the given texts. */
async function readQuestion(page: Page, texts: string[]) {
  const question = page.getByRole("main").locator("p.text-3xl");
  await expect(question).toHaveText(new RegExp(`^(${texts.join("|")})$`));
  return (await question.textContent())!;
}

const button = (page: Page, name: string) =>
  page.getByRole("main").getByRole("button", { name, exact: true });

/** The question of a quiz, once the result of the previous one is gone. */
async function readWord(page: Page) {
  await expect(button(page, "Don’t know")).toBeEnabled();
  return (await readQuestion(page, Object.keys(WORDS))) as Word;
}

const choice = (page: Page, text: string) =>
  page
    .getByRole("list", { name: "Answers" })
    .getByRole("listitem")
    .filter({ has: page.getByText(text, { exact: true }) })
    .getByRole("button");

async function typeAnswer(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Type the answer" }).fill(text);
  await button(page, "Check").click();
}

async function readAttempts(user: TestUser) {
  return query<{ front: string; game: string; is_correct: boolean }>(
    `select f.front, a.game, a.is_correct from study_attempts a
     join flashcards f on f.id = a.flashcard_id
     join study_sessions s on s.id = a.study_session_id
     where s.user_id = $1 order by a.id`,
    [user.id],
  );
}

async function readCredits(user: TestUser) {
  const rows = await query<{ front: string; credit: number }>(
    `select f.front, c.credit from normal_session_cards c
     join flashcards f on f.id = c.flashcard_id
     join study_sessions s on s.id = c.study_session_id where s.user_id = $1`,
    [user.id],
  );
  return Object.fromEntries(rows.map(({ front, credit }) => [front, credit]));
}

test("multiple choice: a whole session, with one mistake", async ({
  page,
  user,
}) => {
  const { session } = await createWords(user);
  await startRound(page, `${session}/multiple-choice`);

  const mistaken = await readWord(page);
  const wrong = Object.values(WORDS).find((text) => text !== WORDS[mistaken])!;
  await expect(page.getByRole("list", { name: "Answers" }).getByRole("button")).toHaveCount(4);
  await choice(page, wrong).click();
  await expect(choice(page, wrong)).toContainText("your answer, wrong");
  await expect(choice(page, WORDS[mistaken])).toContainText("right answer");
  await expect(page.getByText("1 / 4")).toBeVisible();
  await button(page, "Next").click();

  // One mistake at 0 points: the item needs a fourth round.
  for (const count of [3, 4, 4, 1]) {
    for (let index = 0; index < count; index += 1) {
      const word = await readWord(page);
      await choice(page, WORDS[word]).click();
      await expect(choice(page, WORDS[word])).toContainText("right answer");
      await button(page, "Next").click();
    }
    if (count !== 1) {
      await button(page, "Start next round").click();
    }
  }
  await expect(page.getByText("Session completed!")).toBeVisible();

  const attempts = await readAttempts(user);
  expect(attempts).toHaveLength(13);
  expect(new Set(attempts.map(({ game }) => game))).toEqual(new Set(["multiple_choice"]));
  expect(await query("select 1 from flashcard_progress where user_id = $1", [user.id])).toEqual([]);
});

test("typing: right answers, typos and answers to other items", async ({
  page,
  user,
}) => {
  const typed: Record<Word, { text: string; result: string }> = {
    house: { text: " DOM! ", result: "Correct!" },
    elephant: { text: "slon afyrkanski", result: "Almost right" },
    yellow: { text: "zolty", result: "Almost right" },
    // The answer to another item.
    car: { text: "dom", result: "Not quite" },
  };
  const { session } = await createWords(user);
  await startRound(page, `${session}/type-answer`);

  for (let index = 0; index < 4; index += 1) {
    const word = await readWord(page);
    await typeAnswer(page, typed[word].text);
    await expect(page.getByText(typed[word].result)).toBeVisible();
    await expect(
      page.getByRole("definition").filter({ hasText: WORDS[word] }),
    ).toBeVisible();
    await button(page, "Next").click();
  }
  await expect(page.getByText("Round 1 finished")).toBeVisible();
  expect(await readCredits(user)).toEqual({ house: 1, elephant: 1, yellow: 1, car: 0 });
  expect((await readAttempts(user)).map(({ game }) => game)).toEqual(Array(4).fill("type_answer"));
});

test("typing: synonyms, “I was right” and “Don’t know”", async ({
  page,
  user,
}) => {
  const { session } = await createWords(user, [
    { front: "car", back: "samochód", accepted: ["auto"], wrong: ["autko"] },
  ]);
  const path = `${session}/type-answer`;
  await startRound(page, path);

  await typeAnswer(page, "auto");
  await expect(page.getByText("Correct!")).toBeVisible();
  await button(page, "Next").click();
  await button(page, "Start next round").click();
  expect(await readCredits(user)).toEqual({ car: 1 });

  // One letter from "auto", but listed as wrong. Not saved before deciding.
  await typeAnswer(page, "autko");
  await expect(page.getByText("Not quite")).toBeVisible();
  expect(await readCredits(user)).toEqual({ car: 1 });
  await page.reload();
  await typeAnswer(page, "wóz");
  await button(page, "I was right").click();
  await expect(page.getByText("Round 2 finished")).toBeVisible();
  expect(await readCredits(user)).toEqual({ car: 2 });

  await button(page, "Start next round").click();
  await button(page, "Don’t know").click();
  await expect(page.getByText("Now you know")).toBeVisible();
  await expect(button(page, "I was right")).toHaveCount(0);
  expect(await readCredits(user)).toEqual({ car: 1 });
  await button(page, "Next").click();
  await expect(page.getByText("Round 3 finished")).toBeVisible();
});

test("a wrong typed answer is saved by “Next”", async ({ page, user }) => {
  const { session } = await createWords(user);
  await startRound(page, `${session}/type-answer`);
  const word = await readWord(page);
  await typeAnswer(page, "something else");
  await button(page, "Next").click();
  await expect(button(page, "Don’t know")).toBeEnabled();
  expect(await readAttempts(user)).toEqual([
    { front: word, game: "type_answer", is_correct: false },
  ]);
});

test("the game is chosen at every play, remembered and shares points", async ({
  page,
  user,
}) => {
  const { studySet } = await createWords(user);
  await page.reload();
  const preview = await openPreview(page, "Words");

  async function choose(list: RegExp, option: string) {
    await preview.getByRole("combobox", { name: list }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  }

  await choose(/^Game for/, "Multiple choice");
  await preview.getByRole("button", { name: "Play" }).click();
  await expect(page).toHaveURL(/\/study\/words-\w{8}\/multiple-choice$/);
  await button(page, "Start round").click();
  await expect(page.getByText("Multiple choice (Normal mode)")).toBeVisible();
  const word = await readWord(page);
  await choice(page, WORDS[word]).click();
  await button(page, "Next").click();
  await expect(page.getByText("1 / 4")).toBeVisible();

  await page.goto("/dashboard");
  await openPreview(page, "Words");
  await expect(preview.getByRole("combobox", { name: /^Game for/ })).toHaveText("Multiple choice");
  await choose(/^Game for/, "Type the answer");
  await choose(/^Direction for/, "Answer → Prompt");
  await preview.getByRole("button", { name: "Play" }).click();
  await expect(page).toHaveURL(/\/type-answer\?direction=reverse$/);
  // The same round goes on.
  await expect(page.getByText("1 / 4")).toBeVisible();
  const answer = await readQuestion(page, Object.values(WORDS));
  const expected = ITEMS.find(({ back }) => back === answer)!.front;
  expect(expected).not.toBe(word);
  await page.getByRole("textbox", { name: "Type the prompt" }).fill(expected);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Correct!")).toBeVisible();
  expect(await readCredits(user)).toEqual({ [word]: 1, [expected]: 1 });

  // An FSRS session has only flashcards and does not change the chosen game.
  await createSession(user, studySet.id, "spaced_repetition");
  await page.goto("/dashboard");
  await openPreview(page, "Words");
  const fsrs = preview.getByRole("listitem").filter({ hasText: "FSRS reviews" });
  await expect(fsrs.getByRole("combobox", { name: /^Game for/ })).toHaveText("Flashcards");
  await fsrs.getByRole("button", { name: "Play" }).click();
  await expect(page).toHaveURL(/\/flashcards\?direction=reverse$/);
  await readQuestion(page, ["dom"]);
  await page.goto("/dashboard");
  await openPreview(page, "Words");
  await expect(
    preview
      .getByRole("listitem")
      .filter({ hasText: "Normal mode" })
      .getByRole("combobox", { name: /^Game for/ }),
  ).toHaveText("Type the answer");
});

test("flashcards and choices work from the answer to the prompt", async ({
  page,
  user,
}) => {
  const { session } = await createWords(user);
  await startRound(page, `${session}/flashcards?direction=reverse`);
  const answer = await readQuestion(page, Object.values(WORDS));
  await page.getByRole("button", { name: "Show prompt" }).last().click();
  await readQuestion(page, [ITEMS.find(({ back }) => back === answer)!.front]);
  await button(page, "I know it").click();
  await expect(page.getByText("1 / 4")).toBeVisible();

  await page.goto(`${session}/multiple-choice?direction=reverse`);
  const next = await readQuestion(page, Object.values(WORDS));
  const { front } = ITEMS.find(({ back }) => back === next)!;
  await choice(page, front).click();
  await expect(choice(page, front)).toContainText("right answer");
  expect(Object.keys(await readCredits(user))).toHaveLength(2);
});

test("the mixed direction asks about both sides, the same after a reload", async ({
  page,
  user,
}) => {
  const items = Array.from({ length: 12 }, (_, index) => ({
    front: `front ${index}`,
    back: `back ${index}`,
  }));
  const { session } = await createWords(user, items);
  await startRound(page, `${session}/multiple-choice?direction=mixed`);

  const sides = new Set<string>();
  for (let index = 0; index < 12; index += 1) {
    const texts = items.flatMap(({ front, back }) => [front, back]);
    const question = await readQuestion(page, texts);
    sides.add(question.split(" ")[0]!);
    if (index === 0) {
      const answers = page.getByRole("list", { name: "Answers" });
      const choices = await answers.getByRole("button").allTextContents();
      await page.reload();
      await readQuestion(page, [question]);
      await expect(answers.getByRole("button")).toHaveText(choices);
    }
    const [side, number] = question.split(" ");
    await choice(page, `${side === "front" ? "back" : "front"} ${number}`).click();
    await button(page, "Next").click();
  }
  expect(sides).toEqual(new Set(["front", "back"]));
  expect(Object.values(await readCredits(user))).toEqual(Array(12).fill(1));
});

test("quizzes work with the keyboard alone", async ({ page, user }) => {
  const { session } = await createWords(user);
  await page.goto(`${session}/multiple-choice`);
  await expect(button(page, "Start round")).toBeEnabled();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Space");
  const first = await readWord(page);
  const texts = await page.getByRole("list", { name: "Answers" }).getByRole("button").allTextContents();
  const index = texts.findIndex((text) => text.includes(WORDS[first]));
  await page.keyboard.press("ABCD"[index]!);
  await expect(choice(page, WORDS[first])).toContainText("right answer");
  await page.keyboard.press("Enter");
  await expect(page.getByText("1 / 4")).toBeVisible();
  const second = await readWord(page);
  expect(second).not.toBe(first);

  await page.goto(`${session}/type-answer`);
  await readWord(page);
  await expect(page.getByRole("textbox", { name: "Type the answer" })).toBeFocused();
  // Spaces and letters are typed, not taken for shortcuts.
  await page.keyboard.type("a b c d");
  await expect(page.getByRole("textbox")).toHaveValue("a b c d");
  // A held Enter shows the result, but does not skip it.
  await page.keyboard.down("Enter");
  await expect(page.getByText("Not quite")).toBeVisible();
  for (let repeat = 0; repeat < 5; repeat += 1) {
    await page.keyboard.down("Enter");
  }
  await page.waitForTimeout(300);
  await expect(page.getByText("Not quite")).toBeVisible();
  await page.keyboard.up("Enter");
  await page.keyboard.press("Enter");
  await expect(button(page, "Don’t know")).toBeEnabled();
  await expect(page.getByText("2 / 4")).toBeVisible();
  expect(await readWord(page)).not.toBe(second);
});

test("a double click answers only one question", async ({ page, user }) => {
  const { session } = await createWords(user);
  await startRound(page, `${session}/multiple-choice`);
  await readWord(page);
  await button(page, "Don’t know").dblclick();
  await expect(button(page, "Next")).toBeEnabled();
  await button(page, "Next").dblclick();
  await expect(button(page, "Don’t know")).toBeEnabled();
  await page.waitForTimeout(300);
  expect(await readAttempts(user)).toHaveLength(1);
});

test("small sets have fewer choices, or none", async ({ page, user }) => {
  const { studySet, session } = await createWords(user, ITEMS.slice(0, 2));
  await startRound(page, `${session}/multiple-choice`);
  const word = await readWord(page);
  await expect(page.getByRole("list", { name: "Answers" }).getByRole("button")).toHaveCount(2);

  await query("delete from flashcards where study_set_id = $1 and front <> $2", [studySet.id, word]);
  await page.reload();
  await expect(page.getByText("Not enough answers to choose from")).toBeVisible();
  await page.getByRole("link", { name: "Continue with flashcards" }).click();
  await expect(page).toHaveURL(`${session}/flashcards`);
  await readQuestion(page, [word]);
});

test("addresses: FSRS sessions, old titles and unknown games", async ({
  page,
  user,
}) => {
  const { studySet, session } = await createWords(user);
  const fsrs = await createSession(user, studySet.id, "spaced_repetition");
  await page.goto(`${fsrs}/type-answer?direction=mixed`);
  await expect(page).toHaveURL(`${fsrs}/flashcards?direction=mixed`);

  await page.goto(`${session.replace("words", "old-title")}/type-answer?direction=reverse`);
  await expect(page).toHaveURL(`${session}/type-answer?direction=reverse`);

  await page.goto(`${session}/chess`);
  await expect(page.getByText("This page could not be found")).toBeVisible();
});

test("items changed by the owner during a question", async ({ page, user }) => {
  const { studySet, session } = await createWords(user);
  await startRound(page, `${session}/multiple-choice`);
  const word = await readWord(page);

  // The chosen text is no longer an answer: nothing is saved.
  await query("update flashcards set back = 'nowy' where study_set_id = $1 and front = $2", [studySet.id, word]);
  await choice(page, WORDS[word]).click();
  await expect(choice(page, "nowy")).toBeVisible();
  expect(await readAttempts(user)).toEqual([]);

  await query("delete from flashcards where study_set_id = $1 and front = $2", [studySet.id, word]);
  await choice(page, "nowy").click();
  await expect(page.getByText("0 / 3")).toBeVisible();
  expect(await readWord(page)).not.toBe(word);
  expect(await readAttempts(user)).toEqual([]);
});

test("statistics count the user's own answers in every game", async ({
  page,
  user,
}) => {
  const { studySet } = await createWords(user);
  const stranger = await createUser("Stranger");
  await query("update study_sets set is_public = true where id = $1", [studySet.id]);

  const statistics = `/api/study-sets/${studySet.id}/statistics`;
  expect(await (await page.request.get(statistics)).json()).toEqual({ games: [], hardItems: [] });

  await createSession(stranger, studySet.id);
  await createSession(user, studySet.id);
  async function addAnswers(who: TestUser, front: string, game: string, isCorrect: boolean, count: number) {
    await query(
      `insert into study_attempts (study_session_id, flashcard_id, game, is_correct)
       select (select max(id) from study_sessions where user_id = $1 and study_set_id = $2), f.id, $4, $5
       from flashcards f, generate_series(1, $6::int) where f.study_set_id = $2 and f.front = $3`,
      [who.id, studySet.id, front, game, isCorrect, count],
    );
  }
  await addAnswers(user, "house", "flashcards", true, 2);
  await addAnswers(user, "car", "type_answer", false, 2);
  await addAnswers(user, "car", "type_answer", true, 1);
  await addAnswers(user, "yellow", "flashcards", false, 1);
  await addAnswers(stranger, "house", "multiple_choice", false, 9);

  await page.reload();
  const preview = await openPreview(page, "Words");
  await preview.getByRole("tab", { name: "Statistics" }).click();
  const panel = preview.getByRole("tabpanel", { name: "Statistics" });
  await expect(panel.getByRole("listitem")).toHaveText([
    "Flashcards3 answers · 67% correct",
    "Type the answer3 answers · 33% correct",
    "carsamochód2 wrong of 3",
    "yellowżółty1 wrong of 1",
  ]);

  // Not available without access to the set.
  const foreign = await createStudySet(stranger, "Private");
  const response = await page.request.get(`/api/study-sets/${foreign.id}/statistics`);
  expect(response.status()).toBe(404);
});

test("on a phone, no answer is hidden under the buttons", async ({
  page,
  user,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const { session } = await createWords(user);
  await startRound(page, `${session}/multiple-choice`);
  await readWord(page);
  const last = page.getByRole("list", { name: "Answers" }).getByRole("button").last();
  const [lastBox, unknownBox] = await Promise.all([
    last.boundingBox(),
    button(page, "Don’t know").boundingBox(),
  ]);
  expect(unknownBox!.y).toBeGreaterThanOrEqual(lastBox!.y + lastBox!.height);
});

test("the right spelling is in view on a small screen", async ({
  page,
  user,
}) => {
  await page.setViewportSize({ width: 375, height: 500 });
  const { session } = await createWords(user);
  await startRound(page, `${session}/type-answer`);
  await readWord(page);
  await typeAnswer(page, "something else");
  const answer = page.getByRole("definition").last();
  await expect(answer).toBeVisible();
  const [answerBox, nextBox] = await Promise.all([
    answer.boundingBox(),
    button(page, "Next").boundingBox(),
  ]);
  expect(answerBox!.y + answerBox!.height).toBeLessThanOrEqual(nextBox!.y);
});

test("typing: the browser does not get the answer in advance", async ({
  page,
  user,
}) => {
  const received: Promise<string>[] = [];
  page.on("response", (response) => {
    const type = response.headers()["content-type"] ?? "";
    if (/text\/(html|x-component)/.test(type)) {
      received.push(response.text().catch(() => ""));
    }
  });
  const { session } = await createWords(user);
  await startRound(page, `${session}/type-answer`);
  await readWord(page);
  await page.reload();

  for (let index = 0; index < 4; index += 1) {
    const word = await readWord(page);
    const data = (await Promise.all(received)).join("");
    expect(data).toContain(word);
    expect(data).not.toContain(WORDS[word]);
    await button(page, "Don’t know").click();
    await button(page, "Next").click();
  }
  await expect(page.getByText("Round 1 finished")).toBeVisible();
});
