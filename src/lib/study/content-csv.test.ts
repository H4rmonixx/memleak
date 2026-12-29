import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { decodeCsv, parseContentCsv, skipDuplicates } from "./content-csv";

function parse(csv: string) {
  const content = parseContentCsv(csv);
  assert.equal(content.error, null);
  return {
    items: content.items.map((item) => item.content),
    lines: content.items.map((item) => item.line),
    skipped: content.skipped,
  };
}

function item(front: string, back: string) {
  return {
    front,
    back,
    acceptedAnswers: [],
    wrongAnswers: [],
    explanation: null,
  };
}

test("the example file is valid", async () => {
  const file = await readFile("public/content-example.csv");
  const { items, skipped } = parse(decodeCsv(new Uint8Array(file).buffer));

  assert.deepEqual(skipped, []);
  assert.equal(items.length, 4);
  assert.deepEqual(items[0], {
    ...item("car", "samochód"),
    acceptedAnswers: ["auto", "wóz"],
    wrongAnswers: ["rower", "pociąg", "statek"],
  });
  assert.equal(items[1]?.front, "Good morning, everyone!");
  assert.deepEqual(items[3], item("thank you", "dziękuję"));
});

test("reads quotes, line breaks, other separators and no header", () => {
  assert.deepEqual(parse('a;"b; ""c"""\r\n\r\n;;\r\nd;e;;;\r\n'), {
    items: [item("a", 'b; "c"'), item("d", "e")],
    lines: [1, 4],
    skipped: [],
  });
  assert.deepEqual(parse("a, b\tc").items, [item("a", "b\tc")]);
  assert.deepEqual(parse("a\tb").items, [item("a", "b")]);
  assert.deepEqual(parse('a,b,"x\ny"').items[0]?.acceptedAnswers, [
    "x",
    "y",
  ]);
});

test("reads files in Windows-1250", () => {
  const file = Uint8Array.from([0x9c, 0x2c, 0xb9]);
  assert.equal(decodeCsv(file.buffer), "ś,ą");
});

test("skips wrong rows and reports their lines", () => {
  const { lines, skipped } = parse(
    'front,back\n"a\nb",c\nonly prompt\na,b,,b\na,b,c,d,e,f\ng,h',
  );
  assert.deepEqual(lines, [2, 7]);
  assert.deepEqual(
    skipped.map(({ line }) => line),
    [4, 5, 6],
  );
});

test("leaves out only items identical in every field", () => {
  const content = parseContentCsv(
    'a,b\nA,b\na,b,x\n"c\nd",e\nnew,item\nnew,item',
  );
  assert.equal(content.error, null);

  const { newItems, duplicateCount } = skipDuplicates(content.items, [
    item("a", "b"),
    item("c\r\nd", "e"),
  ]);
  assert.deepEqual(
    newItems.map(({ line }) => line),
    [2, 3, 6],
  );
  assert.equal(duplicateCount, 3);
});

test("rejects empty, unclosed and too long files", () => {
  assert.match(parseContentCsv("front,back").error ?? "", /no items/);
  assert.match(parseContentCsv("").error ?? "", /no items/);
  assert.match(parseContentCsv('a,"b').error ?? "", /never closed/);
  assert.match(
    parseContentCsv("a,b\n".repeat(1001)).error ?? "",
    /up to 1000/,
  );
});
