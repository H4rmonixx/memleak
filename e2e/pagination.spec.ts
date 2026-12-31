import { createStudySets, createUser } from "./database";
import { expect, studySetCard, test } from "./test";

test("shows 6 sets per page and searches all of them", async ({
  page,
  user,
}) => {
  await createStudySets(user, 13);
  await page.reload();
  const cards = page.getByRole("article");
  const pages = page.getByRole("navigation", { name: "Study set pages" });

  await expect(cards.getByRole("heading")).toHaveText([
    "Set 1", "Set 2", "Set 3", "Set 4", "Set 5", "Set 6",
  ]);
  await expect(pages.getByRole("button", { name: "Previous page" })).toBeDisabled();

  await pages.getByRole("button", { name: "Page 3" }).click();
  await expect(cards.getByRole("heading")).toHaveText(["Set 13"]);
  await expect(pages.getByRole("button", { name: "Next page" })).toBeDisabled();

  await pages.getByRole("button", { name: "Previous page" }).click();
  await expect(cards.getByRole("heading")).toHaveText([
    "Set 7", "Set 8", "Set 9", "Set 10", "Set 11", "Set 12",
  ]);

  await page.getByPlaceholder("Search your study sets…").fill("set 1");
  await expect(cards.getByRole("heading")).toHaveText([
    "Set 1", "Set 10", "Set 11", "Set 12", "Set 13",
  ]);
  await expect(pages).toBeHidden();
});

test("hides page numbers for 6 sets", async ({ page, user }) => {
  await createStudySets(user, 6);
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(6);
  await expect(
    page.getByRole("navigation", { name: "Study set pages" }),
  ).toBeHidden();
});

test("pages the public library and pins a set from it", async ({
  page,
  user,
}) => {
  const author = await createUser("Author");
  await createStudySets(author, 8, { isPublic: true });
  expect(author.id).not.toBe(user.id);

  await page.getByRole("tab", { name: "Public" }).click();
  await page.getByRole("button", { name: "Public library" }).click();
  const library = page.getByRole("dialog", { name: "Public study set library" });
  // Other tests add public sets too; the author's name finds only these.
  await library.getByPlaceholder("Search sets or creators…").fill(author.name);
  await expect(library.getByRole("article").getByRole("heading")).toHaveText([
    "Set 1", "Set 2", "Set 3", "Set 4", "Set 5", "Set 6",
  ]);
  await library.getByRole("button", { name: "Page 2" }).click();
  await expect(library.getByRole("article").getByRole("heading")).toHaveText([
    "Set 7", "Set 8",
  ]);

  await library.getByRole("article").first().getByRole("button", { name: "Pin public study set" }).click();
  await expect(
    library.getByRole("button", { name: "Unpin public study set" }),
  ).toHaveCount(1);
  await library.getByRole("button", { name: "Close library" }).click();
  await expect(studySetCard(page, "Set 7")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(1);
});
