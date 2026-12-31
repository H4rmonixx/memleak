import { expect, test as base, type Page } from "@playwright/test";
import { createUser, query, type TestUser } from "./database";

export { expect };

export async function signIn(page: Page, user: TestUser) {
  // All tests log in from one address, which the app limits to 50 attempts.
  await query("delete from login_attempt_counters");
  await page.goto("/login");
  await page.getByLabel("Adres e-mail").fill(user.email);
  await page.getByLabel("Hasło").fill(user.password);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page).toHaveURL("/dashboard");
}

/** The card of a study set in the open tab or in the library. */
export function studySetCard(page: Page, title: string) {
  return page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}

/** Opens the preview of a set from the dashboard. */
export async function openPreview(page: Page, title: string) {
  await studySetCard(page, title).getByRole("heading").click();
  const preview = page.getByRole("dialog", { name: title });
  await expect(preview).toBeVisible();
  return preview;
}

export async function expectNotFound(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByText("This page could not be found")).toBeVisible();
}

export const test = base.extend<{ user: TestUser }>({
  /** A new user, already logged in on `page`. */
  user: async ({ page }, provide) => {
    const user = await createUser();
    await signIn(page, user);
    await provide(user);
  },
});
