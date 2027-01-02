import { access } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createStudySet, createUser, makeFriends, query } from "./database";
import { expect, expectNotFound, studySetCard, test } from "./test";

// Every table that belongs to a set, directly or through its items or sessions.
const COUNT_SET_ROWS = `
  with
    cards as (select id from flashcards where study_set_id = $1),
    sessions as (select id from study_sessions where study_set_id = $1),
    rounds as (
      select id from normal_rounds
      where study_session_id = any(array(select id from sessions))
    )
  select
    (select count(*)::int from cards) as cards,
    (select count(*)::int from sessions) as sessions,
    (select count(*)::int from rounds) as rounds,
    (select count(*)::int from study_set_shares where study_set_id = $1) as shares,
    (select count(*)::int from study_set_pins where study_set_id = $1) as pins`;

function countCardRows(cardIds: number[]) {
  return query(`
    select
      (select count(*)::int from normal_round_cards where flashcard_id = any($1)) as round_cards,
      (select count(*)::int from normal_session_cards where flashcard_id = any($1)) as session_cards,
      (select count(*)::int from study_attempts where flashcard_id = any($1)) as attempts,
      (select count(*)::int from fsrs_cards where flashcard_id = any($1)) as fsrs_cards,
      (select count(*)::int from flashcard_images where flashcard_id = any($1)) as images`,
    [cardIds],
  );
}
function exists(file: string) {
  return access(file).then(
    () => true,
    () => false,
  );
}

test("deletes a set with everything that belongs to it", async ({
  page,
  user,
}) => {
  const friend = await createUser("Friend");
  await makeFriends(user, friend);
  await createStudySet(user, "Stays", { items: ["other"] });
  const { id, linkCode } = await createStudySet(user, "Doomed", {
    items: ["hello", "bye"],
  });

  // A photo added in the editor, so that there are real files.
  await page.goto(`/edit/doomed-${linkCode}`);
  await page.getByRole("button", { name: /hello/ }).click();
  await page.locator('input[name="frontImage"]').setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 40, height: 30, channels: 3, background: "teal" },
    })
      .png()
      .toBuffer(),
  });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("form", { name: "Item 1" })).toBeHidden();

  const cardIds = (
    await query<{ id: number }>("select id from flashcards where study_set_id = $1", [id])
  ).map((card) => card.id);
  const [image] = await query<{ file_key: string }>(
    "select file_key from flashcard_images where flashcard_id = any($1)",
    [cardIds],
  );
  const files = ["full", "thumb"].map((size) =>
    path.join(process.env["UPLOADS_DIR"]!, `${image!.file_key}-${size}.webp`),
  );
  expect(await Promise.all(files.map(exists))).toEqual([true, true]);

  // Data of the owner and of a friend in every other table.
  const users = [user.id, friend.id];
  await query("insert into study_set_shares (study_set_id, user_id) values ($1, $2)", [id, friend.id]);
  await query("insert into study_set_pins (study_set_id, user_id) values ($1, $2)", [id, friend.id]);
  await query("insert into study_sessions (study_set_id, user_id) select $1, unnest($2::int[])", [id, users]);
  await query("insert into normal_rounds (study_session_id, number) select id, 1 from study_sessions where study_set_id = $1", [id]);
  await query(
    `insert into normal_round_cards (round_id, flashcard_id, position)
     select r.id, c.id, c.position from normal_rounds r
     join study_sessions s on s.id = r.study_session_id
     join flashcards c on c.study_set_id = s.study_set_id where s.study_set_id = $1`,
    [id],
  );
  for (const [table, columns, values] of [
    ["normal_session_cards", "credit", "1"],
    ["study_attempts", "is_correct", "true"],
  ]) {
    await query(
      `insert into ${table} (study_session_id, flashcard_id, ${columns})
       select s.id, c.id, ${values} from study_sessions s
       join flashcards c on c.study_set_id = s.study_set_id where s.study_set_id = $1`,
      [id],
    );
  }
  await query(
    `insert into fsrs_cards
       (study_session_id, flashcard_id, question_side, state, stability, difficulty, due_at, last_reviewed_at)
     select s.id, c.id, 'front', 'review', 2, 5, now(), now() from study_sessions s
     join flashcards c on c.study_set_id = s.study_set_id where s.study_set_id = $1`,
    [id],
  );
  await query("insert into fsrs_days (study_session_id, day_starts_at) select id, now() from study_sessions where study_set_id = $1", [id]);
  expect(await query(COUNT_SET_ROWS, [id])).toEqual([
    { cards: 2, sessions: 2, rounds: 2, shares: 1, pins: 1 },
  ]);
  expect(await countCardRows(cardIds)).toEqual([
    { round_cards: 4, session_cards: 4, attempts: 4, fsrs_cards: 4, images: 1 },
  ]);

  await page.getByRole("button", { name: "Delete set" }).click();
  await page.getByRole("button", { name: "No, keep it" }).click();
  await expect(page.getByRole("dialog", { name: "Delete this study set?" })).toBeHidden();
  expect(await query("select 1 from study_sets where id = $1", [id])).toHaveLength(1);

  await page.getByRole("button", { name: "Delete set" }).click();
  await page.getByRole("button", { name: "Yes, delete set" }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(studySetCard(page, "Stays")).toBeVisible();
  await expect(studySetCard(page, "Doomed")).toHaveCount(0);
  await expectNotFound(page, `/edit/doomed-${linkCode}`);

  expect(await query("select title from study_sets where owner_id = $1", [user.id])).toEqual([{ title: "Stays" }]);
  expect(await query(COUNT_SET_ROWS, [id])).toEqual([
    { cards: 0, sessions: 0, rounds: 0, shares: 0, pins: 0 },
  ]);
  expect(await countCardRows(cardIds)).toEqual([
    { round_cards: 0, session_cards: 0, attempts: 0, fsrs_cards: 0, images: 0 },
  ]);
  expect(await Promise.all(files.map(exists))).toEqual([false, false]);
});
