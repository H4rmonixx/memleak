import assert from "node:assert/strict";
import test from "node:test";
import { countPages, loadPage, visiblePages } from "./pagination";

const numbers = Array.from({ length: 13 }, (_, index) => index + 1);

function loadNumbers(page: number, items = numbers) {
  return loadPage({
    page,
    pageSize: 6,
    count: async () => items.length,
    load: async (offset, limit) => items.slice(offset, offset + limit),
  });
}

test("counts pages, with one page for an empty list", () => {
  assert.equal(countPages(0, 6), 1);
  assert.equal(countPages(6, 6), 1);
  assert.equal(countPages(7, 6), 2);
});

test("loads only the requested page", async () => {
  assert.deepEqual(await loadNumbers(2), {
    items: [7, 8, 9, 10, 11, 12],
    page: 2,
    pageCount: 3,
    totalCount: 13,
  });
});

test("a page past the end becomes the last one", async () => {
  const last = await loadNumbers(9);
  assert.deepEqual([last.items, last.page], [[13], 3]);

  const empty = await loadNumbers(2, []);
  assert.deepEqual([empty.items, empty.page], [[], 1]);
});

test("shows every page number while there are few", () => {
  assert.deepEqual(visiblePages(1, 1), [1]);
  assert.deepEqual(visiblePages(4, 7), [1, 2, 3, 4, 5, 6, 7]);
});

test("skips distant pages while there are many", () => {
  assert.deepEqual(visiblePages(4, 20), [1, 2, 3, 4, 5, "gap", 20]);
  assert.deepEqual(visiblePages(10, 20), [1, "gap", 9, 10, 11, "gap", 20]);
  assert.deepEqual(visiblePages(17, 20), [1, "gap", 16, 17, 18, 19, 20]);
});
