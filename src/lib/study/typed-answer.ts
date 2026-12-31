/**
 * Checks typed answers. Forgives what comes from typing fast, not from
 * remembering badly.
 */

/** `typo`: counts as known, but the right spelling should be shown. */
export type Verdict = "correct" | "typo" | "wrong";

const ALPHABETS = "\\p{Script=Latin}\\p{Script=Greek}\\p{Script=Cyrillic}";
// One character is a whole word or syllable here, so none can be forgiven.
const NON_ALPHABETIC =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const ACCENTS = new RegExp(`(?<=[${ALPHABETS}]\\p{Mark}*)\\p{Mark}+`, "gu");
// Letters whose accent is not a separate mark in Unicode.
const SPECIAL_LETTERS: Record<string, string> = {
  ł: "l",
  ø: "o",
  đ: "d",
  ı: "i",
  ß: "ss",
  æ: "ae",
  œ: "oe",
};

/** Without letter case, repeated spaces and punctuation; keeps "C#" and "3.5". */
function simplify(text: string) {
  const simplified = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘ʼ`´]/gu, "'")
    .replace(/[!?;"„”“«»()[\]{}¿¡…]/gu, " ")
    // Inside a number these are not punctuation.
    .replace(/(?<!\d)[.,:]|[.,:](?!\d)/gu, " ")
    .replace(/[-–—](?!\d)|(?<=\p{L})[-–—]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  return simplified || text.trim();
}

/** Texts with the same result are the same answer. */
export function normalizeAnswer(text: string) {
  return simplify(text).replaceAll("'", "");
}

function removeAccents(text: string) {
  return text
    .replace(/[łøđıßæœ]/g, (letter) => SPECIAL_LETTERS[letter]!)
    .normalize("NFD")
    .replace(ACCENTS, "")
    .normalize("NFC");
}

/** Added, missing, changed and swapped neighboring letters each count as one. */
function countTypos(first: string, second: string) {
  const a = [...first];
  const b = [...second];
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      const cost = a[row - 1] === b[column - 1] ? 0 : 1;
      let typos = Math.min(
        previous[column]! + 1,
        current[column - 1]! + 1,
        previous[column - 1]! + cost,
      );
      if (
        row > 1 &&
        column > 1 &&
        a[row - 1] === b[column - 2] &&
        a[row - 2] === b[column - 1]
      ) {
        typos = Math.min(typos, beforePrevious[column - 2]! + 1);
      }
      current.push(typos);
    }
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length]!;
}

/** How many typos a word of the right answer can have. */
export function allowedTypos(word: string) {
  const { length } = [...word];
  if (length < 4 || NON_ALPHABETIC.test(word)) {
    return 0;
  }
  return length < 8 ? 1 : 2;
}

/** One letter changes the meaning: "15" and "16", "can" and "can't". */
function mustBeExact(word: string) {
  return /\d|n't$/u.test(word);
}

function hasOnlyTypos(typed: string, expected: string) {
  const typedWords = removeAccents(typed).split(" ");
  const expectedWords = removeAccents(expected).split(" ");
  const strict = [...typedWords, ...expectedWords].some(mustBeExact);

  if (typedWords.length !== expectedWords.length) {
    // Only a missing or an added space.
    return !strict && typedWords.join("") === expectedWords.join("");
  }
  return expectedWords.every((word, index) => {
    const typedWord = typedWords[index]!;
    const plainWord = word.replaceAll("'", "");
    const plainTypedWord = typedWord.replaceAll("'", "");
    if (plainWord === plainTypedWord) {
      return true;
    }
    if (mustBeExact(word) || mustBeExact(typedWord)) {
      return false;
    }
    return countTypos(plainTypedWord, plainWord) <= allowedTypos(plainWord);
  });
}

/**
 * @param correct Right answers, the main one first.
 * @param incorrect Answers that are wrong even one letter away from a right
 * one, such as the answers to other items.
 * @returns The verdict and the right answer closest to the typed one.
 */
export function checkTypedAnswer(
  typed: string,
  { correct, incorrect }: { correct: string[]; incorrect: string[] },
): { verdict: Verdict; expected: string } {
  const wrong = { verdict: "wrong", expected: correct[0]! } as const;
  const trimmed = typed.trim();
  if (!trimmed) {
    return wrong;
  }

  // Letter case matters only when the author made it matter: "Co" and "CO".
  if (!correct.includes(trimmed) && incorrect.includes(trimmed)) {
    return wrong;
  }

  const normalized = normalizeAnswer(trimmed);
  const exact = correct.find((answer) => normalizeAnswer(answer) === normalized);
  if (exact !== undefined) {
    return { verdict: "correct", expected: exact };
  }
  if (incorrect.some((answer) => normalizeAnswer(answer) === normalized)) {
    return wrong;
  }

  const withoutAccents = removeAccents(normalized);
  const isSameWithoutAccents = (answer: string) =>
    removeAccents(normalizeAnswer(answer)) === withoutAccents;
  const unaccented = correct.find(isSameWithoutAccents);
  if (unaccented !== undefined) {
    return { verdict: "typo", expected: unaccented };
  }
  if (incorrect.some(isSameWithoutAccents)) {
    return wrong;
  }

  const simplified = simplify(trimmed);
  const mistyped = correct.find((answer) =>
    hasOnlyTypos(simplified, simplify(answer)),
  );
  return mistyped === undefined
    ? wrong
    : { verdict: "typo", expected: mistyped };
}

export type TextPart = { text: string; isDifferent: boolean };

/** Splits a text into parts, marking the letters missing from the other one. */
export function markDifferences(text: string, other: string): TextPart[] {
  const letters = [...text];
  const a = letters.map((letter) => letter.toLowerCase());
  const b = [...other].map((letter) => letter.toLowerCase());
  // lengths[i][j]: the longest common subsequence of a from i and b from j.
  const lengths = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i]![j] =
        a[i] === b[j]
          ? lengths[i + 1]![j + 1]! + 1
          : Math.max(lengths[i + 1]![j]!, lengths[i]![j + 1]!);
    }
  }

  const parts: TextPart[] = [];
  let j = 0;
  letters.forEach((letter, i) => {
    while (
      j < b.length &&
      a[i] !== b[j] &&
      lengths[i]![j + 1]! >= lengths[i + 1]![j]!
    ) {
      j += 1;
    }
    const isDifferent = j >= b.length || a[i] !== b[j];
    if (!isDifferent) {
      j += 1;
    }
    const last = parts.at(-1);
    if (last?.isDifferent === isDifferent) {
      last.text += letter;
    } else {
      parts.push({ text: letter, isDifferent });
    }
  });
  return parts;
}
