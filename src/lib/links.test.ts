import assert from "node:assert/strict";
import test from "node:test";
import {
  linkSegment,
  parseLinkCode,
  sessionPath,
  slugify,
  studySetEditPath,
} from "./links";

const linkCode = "k3f9x2ab";

test("makes readable slugs from titles", () => {
  assert.equal(slugify("English basics"), "english-basics");
  assert.equal(slugify("  Żółte SŁÓWKA! / część 2 "), "zolte-slowka-czesc-2");
  assert.equal(slugify("日本語 🎌"), "");
});

test("cuts long titles after a whole word", () => {
  assert.equal(
    slugify("Angielski biznesowy na egzamin końcowy"),
    "angielski-biznesowy-na-egzamin",
  );
  assert.equal(
    slugify("Angielski biznesowy na egzaminy"),
    "angielski-biznesowy-na",
  );
  assert.equal(slugify("a".repeat(40)), "a".repeat(30));
});

test("builds paths, with the code alone when the title gives no slug", () => {
  assert.equal(
    studySetEditPath({ title: "English basics", linkCode }),
    "/edit/english-basics-k3f9x2ab",
  );
  assert.equal(
    sessionPath("English basics", linkCode, {
      game: "multiple_choice",
      direction: "forward",
    }),
    "/study/english-basics-k3f9x2ab/multiple-choice",
  );
  assert.equal(
    sessionPath("English basics", linkCode, {
      game: "flashcards",
      direction: "mixed",
    }),
    "/study/english-basics-k3f9x2ab/flashcards?direction=mixed",
  );
  assert.equal(linkSegment("日本語", linkCode), linkCode);
});

test("reads the code regardless of the title", () => {
  assert.equal(parseLinkCode(linkCode), linkCode);
  assert.equal(parseLinkCode(`old-title-${linkCode}`), linkCode);
  assert.equal(parseLinkCode("12"), null);
  assert.equal(parseLinkCode(`x${linkCode}`), null);
  assert.equal(parseLinkCode("english-basics"), null);
});
