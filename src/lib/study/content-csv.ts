import {
  validateFlashcardContent,
  type FlashcardContent,
} from "./study-set-validation";

export const MAX_CSV_BYTES = 1024 * 1024;
export const MAX_CSV_ITEMS = 1000;

const COLUMN_COUNT = 5;
const HEADERS = [
  ["front", "back"],
  ["prompt", "answer"],
];

type CsvRow = { line: number; cells: string[] };

export type CsvContent =
  /** The whole file is unusable. */
  | { error: string }
  | {
      error: null;
      items: { line: number; content: FlashcardContent }[];
      /** Rows that cannot be imported, with the reason. */
      skipped: { line: number; message: string }[];
    };

/** Files saved by Excel in Polish are often in Windows-1250, not UTF-8. */
export function decodeCsv(file: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(file);
  } catch {
    return new TextDecoder("windows-1250").decode(file);
  }
}

/** Picks the separator used most often in the first row, outside quotes. */
function detectSeparator(text: string) {
  const counts = new Map([
    [",", 0],
    [";", 0],
    ["\t", 0],
  ]);
  let quoted = false;

  for (const char of text.trimStart()) {
    if (char === '"') {
      quoted = !quoted;
    } else if (!quoted && (char === "\n" || char === "\r")) {
      break;
    } else if (!quoted && counts.has(char)) {
      counts.set(char, counts.get(char)! + 1);
    }
  }

  return [...counts].reduce((best, next) => (next[1] > best[1] ? next : best))[0];
}

/** Returns null when a quoted cell is never closed. */
function readRows(text: string): CsvRow[] | null {
  const separator = detectSeparator(text);
  const rows: CsvRow[] = [];
  let line = 1;
  let row: CsvRow = { line, cells: [] };
  let cell = "";
  let quoted = false;

  function endRow() {
    row.cells.push(cell);
    cell = "";
    if (row.cells.some((value) => value.trim())) {
      rows.push(row);
    }
    row = { line, cells: [] };
  }

  for (let index = 0; index < text.length; index++) {
    const char = text[index]!;
    if (char === "\n") {
      line++;
    }

    if (quoted) {
      if (char !== '"') {
        cell += char;
      } else if (text[index + 1] === '"') {
        cell += '"';
        index++;
      } else {
        quoted = false;
      }
    } else if (char === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (char === separator) {
      row.cells.push(cell);
      cell = "";
    } else if (char === "\n") {
      endRow();
    } else {
      cell += char;
    }
  }
  if (quoted) {
    return null;
  }
  endRow();
  return rows;
}

function isHeader({ cells }: CsvRow) {
  const names = cells.map((cell) => cell.trim().toLowerCase());
  return HEADERS.some(
    ([front, back]) => names[0] === front && names[1] === back,
  );
}

/**
 * Reads one item per row: prompt, answer and optionally other correct answers,
 * wrong answers and an explanation. A header row is optional.
 */
export function parseContentCsv(csv: string): CsvContent {
  const rows = readRows(csv.replaceAll("\r\n", "\n").replaceAll("\r", "\n"));
  if (!rows) {
    return { error: "A quotation mark is never closed." };
  }

  const itemRows = rows[0] && isHeader(rows[0]) ? rows.slice(1) : rows;
  if (itemRows.length === 0) {
    return { error: "There are no items in this file." };
  }
  if (itemRows.length > MAX_CSV_ITEMS) {
    return {
      error: `A file can have up to ${MAX_CSV_ITEMS} items; this one has ${itemRows.length}.`,
    };
  }

  const items: { line: number; content: FlashcardContent }[] = [];
  const skipped: { line: number; message: string }[] = [];
  for (const { line, cells } of itemRows) {
    if (cells.slice(COLUMN_COUNT).some((cell) => cell.trim())) {
      skipped.push({
        line,
        message: `There are more than ${COLUMN_COUNT} columns. Put text that contains the separator in quotation marks.`,
      });
      continue;
    }

    const [front = "", back = "", accepted = "", wrong = "", explanation = ""] =
      cells;
    const content = validateFlashcardContent({
      front,
      back,
      acceptedAnswers: accepted.split(/[|\n]/),
      wrongAnswers: wrong.split(/[|\n]/),
      explanation,
    });
    if (content.error !== null) {
      skipped.push({ line, message: content.error });
    } else {
      items.push({ line, content: content.value });
    }
  }
  return { error: null, items, skipped };
}

type ExistingContent = {
  front: string;
  back: string;
  acceptedAnswers: readonly string[];
  wrongAnswers: readonly string[];
  explanation: string | null;
};

function contentKey(content: ExistingContent) {
  // Text typed in the editor has line breaks sent by the browser as \r\n.
  return JSON.stringify([
    content.front.replaceAll("\r\n", "\n"),
    content.back.replaceAll("\r\n", "\n"),
    content.acceptedAnswers,
    content.wrongAnswers,
    content.explanation,
  ]);
}

/**
 * Leaves out items identical in every field to one already in the set, or to
 * an earlier one in the file. Letter case matters. Photos are not compared.
 */
export function skipDuplicates<Item extends { content: FlashcardContent }>(
  items: Item[],
  existing: readonly ExistingContent[],
) {
  const known = new Set(existing.map(contentKey));
  const newItems = items.filter(({ content }) => {
    const key = contentKey(content);
    const isNew = !known.has(key);
    known.add(key);
    return isNew;
  });
  return { newItems, duplicateCount: items.length - newItems.length };
}
