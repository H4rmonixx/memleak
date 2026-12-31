import type { Page } from "@playwright/test";
import { createStudySet, query, type TestUser } from "./database";
import { expect, openPreview, test } from "./test";

/** Without the previous page, which Next.js keeps hidden in the document. */
function visiblePage(page: Page) {
  return page.getByRole("main");
}

/** Starts a session from the preview of a set and opens it. */
async function playNewSession(page: Page, title: string) {
  const preview = await openPreview(page, title);
  await preview.getByRole("button", { name: "Start a new session" }).click();
  await preview.getByRole("menuitem", { name: "Normal mode" }).click();
  await preview.getByRole("button", { name: "Play" }).click();
  await expect(page).toHaveURL(/\/study\/[a-z-]+-[0-9a-z]{8}\/flashcards$/);
}

/**
 * Answers every item of the round, unknown ones with "Don’t know". Returns
 * the items in the order they were shown.
 */
async function playRound(page: Page, items: string[], unknown: string[] = []) {
  const shown: string[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const notShown = items.filter((item) => !shown.includes(item));
    // Fails when an item comes back in the same round.
    const prompt = visiblePage(page).getByText(new RegExp(`^(${notShown.join("|")})$`));
    await expect(prompt).toBeVisible();
    const item = (await prompt.textContent())!;
    shown.push(item);

    await page.getByRole("button", { name: "Show answer" }).last().click();
    await expect(visiblePage(page).getByText(`${item} answer`)).toBeVisible();
    await page
      .getByRole("button", {
        name: unknown.includes(item) ? "Don’t know" : "I know it",
      })
      .click();
  }
  return shown;
}

function credits(user: TestUser) {
  return query<{ front: string; credit: number }>(
    `select f.front, c.credit from normal_session_cards c
     join flashcards f on f.id = c.flashcard_id
     join study_sessions s on s.id = c.study_session_id
     where s.user_id = $1 order by f.front`,
    [user.id],
  );
}

test("normal mode repeats items in rounds until all are learned", async ({
  page,
  user,
}) => {
  const items = ["apple", "bread"];
  await createStudySet(user, "Food", { items });
  await page.reload();
  await playNewSession(page, "Food");

  await page.getByRole("button", { name: "Start round" }).click();
  await playRound(page, items);
  await expect(visiblePage(page).getByText("Round 1 finished")).toBeVisible();

  // An unknown item loses a point and waits for the next round.
  await page.getByRole("button", { name: "Start next round" }).click();
  await playRound(page, items, ["bread"]);
  await expect(visiblePage(page).getByText("Round 2 finished")).toBeVisible();
  expect(await credits(user)).toEqual([
    { front: "apple", credit: 2 },
    { front: "bread", credit: 0 },
  ]);

  await page.getByRole("button", { name: "Start next round" }).click();
  await playRound(page, items);
  // "apple" has 3 points, so only "bread" is left.
  for (const round of [4, 5]) {
    await expect(visiblePage(page).getByText(`Round ${round - 1} finished`)).toBeVisible();
    await page.getByRole("button", { name: "Start next round" }).click();
    await playRound(page, ["bread"]);
  }
  await expect(visiblePage(page).getByText("Session completed!")).toBeVisible();

  await page.getByRole("link", { name: "Back to dashboard" }).click();
  // The preview the session was started from is still open.
  const preview = page.getByRole("dialog", { name: "Food" });
  await preview.getByRole("tab", { name: "History" }).click();
  await expect(preview.getByText("Completed")).toBeVisible();

  // The normal mode must not touch the FSRS progress.
  expect(
    await query("select 1 from flashcard_progress where user_id = $1", [user.id]),
  ).toEqual([]);
});

test("an interrupted round continues, also with the keyboard", async ({
  page,
  user,
}) => {
  const items = ["one", "two", "three"];
  await createStudySet(user, "Numbers", { items });
  await page.reload();
  await playNewSession(page, "Numbers");

  await expect(visiblePage(page).getByText("Ready to start?")).toBeVisible();
  await page.keyboard.press("Space");
  const prompt = visiblePage(page).getByText(/^(one|two|three)$/);
  const first = await prompt.textContent();
  await page.keyboard.press("Space");
  await expect(visiblePage(page).getByText(`${first} answer`)).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(prompt).not.toHaveText(first!);
  const second = await prompt.textContent();

  await page.reload();
  await expect(prompt).toHaveText(second!);
  await expect(visiblePage(page).getByText("Round 1")).toBeVisible();
});

test("an FSRS session opens its cards", async ({ page, user }) => {
  await createStudySet(user, "Animals", { items: ["cat", "dog"] });
  await query("insert into study_presets (user_id, name) values ($1, 'Default')", [
    user.id,
  ]);
  await page.reload();
  const preview = await openPreview(page, "Animals");
  await preview.getByRole("button", { name: "Start a new session" }).click();
  await preview.getByRole("menuitem", { name: "FSRS reviews" }).click();
  await page.getByRole("button", { name: "Start FSRS session" }).click();
  await preview.getByRole("button", { name: "Play" }).click();

  await expect(visiblePage(page).getByText("Flashcards (FSRS reviews)")).toBeVisible();
  await expect(visiblePage(page).getByText("cat", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(visiblePage(page).getByText("dog", { exact: true })).toBeVisible();
});
