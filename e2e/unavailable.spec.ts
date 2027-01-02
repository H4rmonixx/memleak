import sharp from "sharp";
import { spawn, type ChildProcess } from "node:child_process";
import { connect, createServer, type AddressInfo, type Server, type Socket } from "node:net";
import { createStudySet, createUser, query } from "./database";
import { expect, signIn, studySetCard, test as base } from "./test";

const TITLE = "MemLeak is temporarily unavailable";

/** Passes connections on to the database, and can be turned off. */
class DatabaseSwitch {
  private server: Server | null = null;
  private sockets = new Set<Socket>();
  port = 0;

  async turnOn() {
    const database = new URL(process.env["DATABASE_URL"]!);
    const server = createServer((socket) => {
      const target = connect(Number(database.port), database.hostname);
      for (const [from, to] of [[socket, target], [target, socket]] as const) {
        this.sockets.add(from);
        from.on("error", () => to.destroy());
        from.on("close", () => {
          this.sockets.delete(from);
          to.destroy();
        });
        from.pipe(to);
      }
    });
    this.server = server;
    await new Promise<void>((resolve) =>
      server.listen(this.port, "127.0.0.1", resolve),
    );
    this.port = (server.address() as AddressInfo).port;
  }

  async turnOff() {
    const { server } = this;
    this.server = null;
    if (server) {
      const closed = new Promise((resolve) => server.close(resolve));
      for (const socket of this.sockets) {
        socket.destroy();
      }
      await closed;
    }
  }
}

async function freePort() {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

/** A second server of the same build, whose database can be turned off. */
const test = base.extend<{ database: DatabaseSwitch; appUrl: string }>({
  database: async ({}, provide) => {
    const database = new DatabaseSwitch();
    await database.turnOn();
    await provide(database);
    await database.turnOff();
  },
  appUrl: async ({ database }, provide) => {
    const databaseUrl = new URL(process.env["DATABASE_URL"]!);
    databaseUrl.hostname = "127.0.0.1";
    databaseUrl.port = String(database.port);
    const port = await freePort();
    const app: ChildProcess = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "--port", String(port)],
      {
        env: { ...process.env, DATABASE_URL: databaseUrl.href },
        stdio: "ignore",
      },
    );
    const url = `http://localhost:${port}`;
    await expect(async () => {
      await fetch(`${url}/icon`);
    }).toPass({ timeout: 15_000 });
    await provide(url);
    app.kill();
  },
  baseURL: async ({ appUrl }, provide) => provide(appUrl),
});

test("without the database, every page says that the app is unavailable", async ({
  page,
  database,
}) => {
  await database.turnOff();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  for (const path of ["/", "/login", "/dashboard", "/study/words-abcd2345/flashcards?direction=reverse"]) {
    const response = await page.goto(path);
    expect(response!.status()).toBe(503);
    expect(response!.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
    // The address stays, so that trying again opens the same page.
    await expect(page).toHaveURL(path);
  }
  expect(errors).toEqual([]);

  await page.goto("/login");
  await database.turnOn();
  await expect(async () => {
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(page.getByLabel("Hasło")).toBeVisible({ timeout: 500 });
  }).toPass();
});

test("the database stops and returns while the app is used", async ({
  page,
  database,
}) => {
  const user = await createUser();
  await createStudySet(user, "Words", { items: ["cat"] });
  await signIn(page, user);
  const edit = studySetCard(page, "Words").getByRole("link", { name: "Edit" });
  await expect(edit).toBeVisible();

  await database.turnOff();
  // Longer than the last result of the check is remembered.
  await page.waitForTimeout(2_100);
  await edit.click();
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
  await expect(page).toHaveURL(/\/edit\/words-/);

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
  await database.turnOn();
  await expect(async () => {
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(edit).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page).toHaveURL("/dashboard");
});

test("a database that stops between checks gives an error page", async ({
  page,
  database,
}) => {
  const user = await createUser();
  await signIn(page, user);
  // The result of this check is still remembered by the next request.
  await page.goto("/dashboard");
  await database.turnOff();
  await page.goto("/dashboard");
  await expect(
    page
      .getByRole("heading", { name: "Something went wrong" })
      .or(page.getByRole("heading", { name: TITLE })),
  ).toBeVisible();

  await expect(async () => {
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: TITLE })).toBeVisible({ timeout: 500 });
  }).toPass();
});

test("a form sent without the database gives an error page", async ({
  page,
  database,
}) => {
  await page.goto("/login");
  await database.turnOff();
  await page.getByLabel("Adres e-mail").fill("someone@example.test");
  await page.getByLabel("Hasło").fill("not-a-real-password");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(
    page.getByRole("heading", { name: "Something went wrong" }),
  ).toBeVisible();
});

test("the editor keeps everything that could not be saved", async ({
  page,
  database,
}) => {
  const user = await createUser();
  const { id, linkCode } = await createStudySet(user, "Words", {
    items: ["cat", "dog"],
  });
  await signIn(page, user);
  await page.goto(`/edit/words-${linkCode}`);

  const details = page.getByRole("form", { name: "Study set details" });
  const newItem = page.getByRole("form", { name: "New item" });
  const item = page.getByRole("form", { name: "Item 1" });
  const saveFailed = /^This could not be saved/;

  await details.getByLabel("Name").fill("Better words");
  await page.getByRole("button", { name: "Add item" }).click();
  await newItem.getByRole("textbox", { name: "Prompt" }).fill("fish");
  await newItem.getByRole("textbox", { name: "Answer", exact: true }).fill("ryba");
  await newItem.getByText("More options").click();
  await newItem.getByLabel(/^Explanation/).fill("It swims.");
  await newItem.getByLabel("Prompt photo").setInputFiles({
    name: "fish.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 40, height: 30, channels: 3, background: "teal" },
    })
      .png()
      .toBuffer(),
  });
  await page.getByRole("button", { name: /^Edit item 1/ }).click();
  await item.getByRole("textbox", { name: "Answer", exact: true }).fill("kot");

  async function expectEverythingKept() {
    await expect(details.getByLabel("Name")).toHaveValue("Better words");
    await expect(newItem.getByRole("textbox", { name: "Prompt" })).toHaveValue("fish");
    await expect(newItem.getByRole("textbox", { name: "Answer", exact: true })).toHaveValue("ryba");
    await expect(newItem.getByLabel(/^Explanation/)).toHaveValue("It swims.");
    await expect(newItem.getByText("fish.png will be added when you save.")).toBeVisible();
    await expect(item.getByRole("textbox", { name: "Answer", exact: true })).toHaveValue("kot");
  }

  await database.turnOff();
  await details.getByRole("button", { name: "Save" }).click();
  await expect(details.getByRole("alert")).toHaveText(saveFailed);
  await newItem.getByRole("button", { name: "Add", exact: true }).click();
  await expect(newItem.getByRole("alert")).toHaveText(saveFailed);
  await item.getByRole("button", { name: "Save" }).click();
  await expect(item.getByRole("alert")).toHaveText(saveFailed);
  await expectEverythingKept();

  // Actions that only ask for a confirmation must not lose it either.
  await item.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(item.getByRole("button", { name: "Save" })).toBeEnabled();
  for (const [open, confirm, cancel] of [
    ["Wipe", "Wipe 2 items", "Cancel"],
    ["Delete set", "Yes, delete set", "No, keep it"],
  ] as const) {
    await page.getByRole("button", { name: open, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: confirm }).click();
    await expect(dialog.getByText("This did not work.")).toBeVisible();
    await dialog.getByRole("button", { name: cancel }).click();
  }
  await expectEverythingKept();

  // Still guarded against leaving, and everything can be saved later.
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Dashboard" }).click();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await database.turnOn();
  await item.getByRole("button", { name: "Save" }).click();
  await expect(item).toBeHidden();
  await newItem.getByRole("button", { name: "Add", exact: true }).click();
  await expect(newItem.getByText("Added.")).toBeVisible();
  await expect(newItem.getByRole("textbox", { name: "Prompt" })).toHaveValue("");
  await expect(newItem.getByText("fish.png")).toHaveCount(0);
  await details.getByRole("button", { name: "Save" }).click();
  await expect(details.getByRole("status")).toHaveText("Saved.");

  expect(
    await query(
      `select f.front, f.back, f.explanation, s.title, count(i.id)::int as photos
       from flashcards f join study_sets s on s.id = f.study_set_id
       left join flashcard_images i on i.flashcard_id = f.id
       where s.id = $1 group by f.id, s.id order by f.position`,
      [id],
    ),
  ).toEqual([
    { front: "cat", back: "kot", explanation: null, title: "Better words", photos: 0 },
    { front: "dog", back: "dog answer", explanation: null, title: "Better words", photos: 0 },
    { front: "fish", back: "ryba", explanation: "It swims.", title: "Better words", photos: 1 },
  ]);
});
