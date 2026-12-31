import type { Page } from "@playwright/test";
import sharp from "sharp";
import {
  createStudySet,
  createUser,
  makeFriends,
  query,
  startTransaction,
  type TestUser,
} from "./database";
import { expect, signIn, test } from "./test";

// What a friend sees when the owner changes the set during their session.

const DELETE_ITEM =
  "delete from flashcards where study_set_id = $1 and front = $2";

async function createSharedSession(
  user: TestUser,
  items: string[],
  mode = "normal",
) {
  const owner = await createUser("Owner");
  await makeFriends(owner, user);
  const studySet = await createStudySet(owner, "Words", { items });
  await query(
    "insert into study_set_shares (study_set_id, user_id) values ($1, $2)",
    [studySet.id, user.id],
  );
  const [session] = await query<{ link_code: string }>(
    `insert into study_sessions (study_set_id, user_id, mode)
     values ($1, $2, $3) returning link_code`,
    [studySet.id, user.id, mode],
  );
  return {
    owner,
    studySet,
    path: `/study/words-${session!.link_code}/flashcards`,
  };
}

/** The prompt of the current item. */
function currentPrompt(page: Page) {
  return page.getByRole("main").getByText(/^(one|two|three)$/);
}

async function startRound(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole("button", { name: "Start round" }).click();
  await expect(currentPrompt(page)).toBeVisible();
  return (await currentPrompt(page).textContent())!;
}

async function answerItem(page: Page) {
  await page.getByRole("button", { name: "Show answer" }).last().click();
  await page.getByRole("button", { name: "I know it" }).click();
}

test("deleted items are skipped", async ({ page, user }) => {
  const { studySet, path } = await createSharedSession(user, [
    "one",
    "two",
    "three",
  ]);
  const first = await startRound(page, path);

  await query(DELETE_ITEM, [studySet.id, first]);
  await answerItem(page);
  await expect(page.getByText("0 / 2")).toBeVisible();
  await expect(currentPrompt(page)).not.toHaveText(first);

  await query("delete from flashcards where study_set_id = $1", [studySet.id]);
  await answerItem(page);
  await expect(page.getByText("Nothing to study yet")).toBeVisible();
});

test("an item deleted while its answer is being saved is skipped", async ({
  page,
  user,
}) => {
  const { studySet, path } = await createSharedSession(user, ["one", "two"]);
  const first = await startRound(page, path);

  const finishDeleting = await startTransaction(DELETE_ITEM, [
    studySet.id,
    first,
  ]);
  try {
    await answerItem(page);
    // The answer waits for the deletion.
    await expect(page.getByRole("button", { name: "I know it" })).toBeDisabled();
    await page.waitForTimeout(300);
  } finally {
    await finishDeleting();
  }

  await expect(page.getByText("0 / 1")).toBeVisible();
  await expect(currentPrompt(page)).not.toHaveText(first);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

for (const { change, sql, title } of [
  {
    change: "the set is deleted",
    sql: "delete from study_sets where id = $1",
    title: "This study set is no longer available",
  },
  {
    change: "sharing stops",
    sql: "delete from study_set_shares where study_set_id = $1",
    title: "This study set is no longer available",
  },
  {
    change: "the session is canceled",
    sql: "update study_sessions set cancelled_at = now(), ended_at = now() where study_set_id = $1",
    title: "This session was canceled",
  },
]) {
  test(`explains why a session ended when ${change}`, async ({
    page,
    user,
  }) => {
    const { studySet, path } = await createSharedSession(user, ["one", "two"]);
    await startRound(page, path);

    await query(sql, [studySet.id]);
    await answerItem(page);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("button", { name: "I know it" })).toHaveCount(0);

    await page.getByRole("link", { name: "Back to dashboard" }).click();
    await expect(page).toHaveURL("/dashboard");
  });
}

test("an error is shown above the answer buttons", async ({ page, user }) => {
  const { path } = await createSharedSession(user, ["one"]);
  await startRound(page, path);

  await query("delete from login_sessions where user_id = $1", [user.id]);
  await answerItem(page);
  const error = page
    .getByRole("alert")
    .filter({ hasText: "You are logged out. Log in to continue." });
  await expect(error).toBeVisible();
  // Its bottom edge, without scrolling: the buttons stay above the content.
  const isCovered = await error.evaluate((element) => {
    const { left, bottom } = element.getBoundingClientRect();
    return !element.contains(
      document.elementFromPoint(left + 20, bottom - 3),
    );
  });
  expect(isCovered).toBe(false);
});

for (const mode of ["normal", "spaced_repetition"]) {
  test(`a deleted photo leaves only the text, ${mode}`, async ({
    page,
    user,
    browser,
  }) => {
    const { owner, studySet, path } = await createSharedSession(
      user,
      ["one"],
      mode,
    );
    const ownerContext = await browser.newContext();
    const ownerPage = await ownerContext.newPage();
    await signIn(ownerPage, owner);
    await ownerPage.goto(`/edit/words-${studySet.linkCode}`);
    await ownerPage.getByRole("button", { name: /Edit item 1/ }).click();
    const form = ownerPage.getByRole("form", { name: "Item 1" });
    await form.locator('input[name="backImage"]').setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: await sharp({
        create: { width: 600, height: 400, channels: 3, background: "teal" },
      })
        .png()
        .toBuffer(),
    });
    await form.getByRole("button", { name: "Save" }).click();
    await expect(form).toBeHidden();
    await ownerContext.close();

    if (mode === "normal") {
      await startRound(page, path);
    } else {
      await page.goto(path);
    }
    const photo = page.getByRole("button", { name: /Enlarge photo/ });
    await page.getByRole("button", { name: "Show answer" }).first().click();
    await expect(photo).toBeVisible();

    await page.reload();
    await expect(currentPrompt(page)).toBeVisible();
    // Also from the browser's cache, as if it had not been seen yet.
    await page.route("**/api/flashcard-images/**", (route) => route.continue());
    await query(DELETE_ITEM, [studySet.id, "one"]);
    await page.getByRole("button", { name: "Show answer" }).first().click();
    await expect(page.getByText("one answer")).toBeVisible();
    await expect(photo).toHaveCount(0);
  });
}
