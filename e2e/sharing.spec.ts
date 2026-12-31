import { createStudySet, createUser, makeFriends } from "./database";
import {
  expect,
  expectNotFound,
  openPreview,
  signIn,
  studySetCard,
  test,
} from "./test";

test("a friend can use a shared set until sharing stops", async ({
  page,
  user,
  browser,
}) => {
  const friend = await createUser("Friend");
  await makeFriends(user, friend);
  const { linkCode } = await createStudySet(user, "Shared words", {
    items: ["hello"],
  });
  const friendContext = await browser.newContext();
  const friendPage = await friendContext.newPage();
  await signIn(friendPage, friend);

  await page.reload();
  const preview = await openPreview(page, "Shared words");
  await preview.getByRole("button", { name: "Share", exact: true }).click();
  const sharing = page.getByRole("dialog", { name: "Share study set" });
  await sharing.getByRole("button", { name: `Share with ${friend.name}` }).click();
  await expect(sharing.getByText("Shared with 1 of 1 friend")).toBeVisible();

  await friendPage.reload();
  await friendPage.getByRole("tab", { name: "Shared with me" }).click();
  const friendPreview = await openPreview(friendPage, "Shared words");
  await expect(friendPreview.getByText("hello", { exact: true })).toBeVisible();
  // Sharing is for studying only.
  await expect(friendPreview.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expectNotFound(friendPage, `/edit/shared-words-${linkCode}`);

  const stopSharing = sharing.getByRole("button", {
    name: `Stop sharing with ${friend.name}`,
  });
  await stopSharing.click();
  await page.getByRole("button", { name: "No, keep sharing" }).click();
  await expect(sharing.getByText("Shared with 1 of 1 friend")).toBeVisible();
  await stopSharing.click();
  await page.getByRole("button", { name: "Yes, stop sharing" }).click();
  await expect(sharing.getByText("Not shared with any friends yet")).toBeVisible();

  await friendPage.goto("/dashboard");
  await friendPage.getByRole("tab", { name: "Shared with me" }).click();
  await expect(
    friendPage.getByText("No study sets have been shared with you."),
  ).toBeVisible();
  await expect(studySetCard(friendPage, "Shared words")).toHaveCount(0);
  await friendContext.close();
});
