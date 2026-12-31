import { createUser, pauseUserLoading } from "./database";
import { expect, signIn, test } from "./test";

test("logs in only with the right password, then logs out", async ({ page }) => {
  const user = await createUser();

  await page.goto("/login");
  await page.getByLabel("Adres e-mail").fill(user.email);
  await page.getByLabel("Hasło").fill("wrong password");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL("/login");

  await signIn(page, user);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("button", { name: "Profile menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).not.toHaveURL("/dashboard");
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/login");
});

test("a closed side menu casts no shadow on the page", async ({ page }) => {
  await page.goto("/");
  const drawer = page.locator("#header-menu-drawer");
  // Tailwind leaves transparent shadows in the list.
  const visibleShadow = /rgba?\((?!0, 0, 0, 0\))/;

  await expect(drawer).not.toHaveCSS("box-shadow", visibleShadow);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(drawer).toHaveCSS("box-shadow", visibleShadow);
});

for (const width of [1280, 390]) {
  test(`opens a profile menu clicked before the user loads, ${width}px`, async ({
    page,
    user,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    const resumeUserLoading = await pauseUserLoading();
    try {
      await page.goto("/dashboard", { waitUntil: "commit" });
      if (width < 768) {
        await page.getByRole("button", { name: "Open menu" }).click();
      }
      const profile = page.getByRole("button", { name: "Profile menu" });
      await expect(profile).toHaveText("Profile");
      await profile.click();
    } finally {
      await resumeUserLoading();
    }

    await expect(
      page.getByRole("button", { name: "Profile menu" }),
    ).toHaveText(user.name);
    await expect(page.getByRole("menuitem", { name: "Log out" })).toBeVisible();
  });
}

for (const path of [
  "/dashboard",
  "/edit/any-set-aaaaaaaa",
  "/study/any-set-aaaaaaaa/flashcards",
]) {
  test(`asks to log in before opening ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/login");
  });
}
