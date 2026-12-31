import { createStudySet, createUser, query } from "./database";
import { expect, expectNotFound, test } from "./test";

test("creates a set and adds, edits and deletes items", async ({
  page,
  user,
}) => {
  await page.getByRole("button", { name: "Create study set" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("Żółte słówka");
  await page.getByRole("button", { name: "Create and continue" }).click();
  await expect(page).toHaveURL(/\/edit\/zolte-slowka-[0-9a-z]{8}$/);
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toHaveText("HomeDashboardŻółte słówkaEditor");

  for (const [prompt, answer] of [
    ["hello", "cześć"],
    ["thanks", "dzięki"],
  ]) {
    await page.getByRole("textbox", { name: "Prompt" }).fill(prompt!);
    await page.getByRole("textbox", { name: "Answer", exact: true }).fill(answer!);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("listitem").filter({ hasText: prompt })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Prompt" })).toHaveValue("");
  }
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: /hello/ }).click();
  await page.getByRole("textbox", { name: "Answer", exact: true }).fill("dzień dobry");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("dzień dobry")).toBeVisible();

  await page.getByRole("button", { name: /thanks/ }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Delete this item?" })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByText("1 item ·")).toBeVisible();

  await page.reload();
  await expect(page.getByText("1 item ·")).toBeVisible();
  expect(
    await query(
      `select f.front, f.back from flashcards f
       join study_sets s on s.id = f.study_set_id where s.owner_id = $1`,
      [user.id],
    ),
  ).toEqual([{ front: "hello", back: "dzień dobry" }]);
});

test("renaming keeps unsaved text and old links work", async ({
  page,
  user,
}) => {
  const { linkCode } = await createStudySet(user, "Old name", {
    items: ["one"],
  });
  await page.goto(`/edit/old-name-${linkCode}`);
  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByRole("textbox", { name: "Prompt" }).fill("not saved yet");

  const details = page.getByRole("form", { name: "Study set details" });
  await details.getByLabel("Name").fill("New name");
  await details.getByRole("button", { name: "Save" }).click();
  await expect(details.getByText("Saved.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Prompt" })).toHaveValue("not saved yet");

  // Leaving with unsaved text needs a confirmation.
  const dashboardLink = page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Dashboard" });
  await dashboardLink.click();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByRole("textbox", { name: "Prompt" })).toHaveValue("not saved yet");
  await dashboardLink.click();
  await page.getByRole("button", { name: "Leave without saving" }).click();
  await expect(page).toHaveURL("/dashboard");

  await page.goto(`/edit/old-name-${linkCode}`);
  await expect(page).toHaveURL(`/edit/new-name-${linkCode}`);
});

test("does not open a set of another user, even a public one", async ({
  page,
  user,
}) => {
  const stranger = await createUser("Stranger");
  const { linkCode } = await createStudySet(stranger, "Not yours", {
    isPublic: true,
  });
  expect(stranger.id).not.toBe(user.id);
  await expectNotFound(page, `/edit/not-yours-${linkCode}`);
});
