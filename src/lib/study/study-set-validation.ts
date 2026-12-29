export const MAX_SET_TITLE_LENGTH = 120;
export const MAX_SET_DESCRIPTION_LENGTH = 1000;
export const MAX_FLASHCARD_SIDE_LENGTH = 500;
export const MAX_EXTRA_ANSWERS = 10;
export const MAX_EXPLANATION_LENGTH = 1000;

type Parsed<Value> =
  | { value: Value; error: null }
  | { value: null; error: string };

function readText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function parseStudySetDetails(
  formData: FormData,
): Parsed<{ title: string; description: string | null }> {
  const title = readText(formData, "title");
  const description = readText(formData, "description");

  if (!title || title.length > MAX_SET_TITLE_LENGTH) {
    return {
      value: null,
      error: `Enter a title between 1 and ${MAX_SET_TITLE_LENGTH} characters.`,
    };
  }
  if (description.length > MAX_SET_DESCRIPTION_LENGTH) {
    return {
      value: null,
      error: `Description must be ${MAX_SET_DESCRIPTION_LENGTH} characters or fewer.`,
    };
  }

  return { value: { title, description: description || null }, error: null };
}

export type FlashcardContent = {
  front: string;
  back: string;
  acceptedAnswers: string[];
  wrongAnswers: string[];
  explanation: string | null;
};

function answersError(label: string, answers: string[]) {
  if (answers.length > MAX_EXTRA_ANSWERS) {
    return `Enter up to ${MAX_EXTRA_ANSWERS} ${label}.`;
  }
  if (answers.some((answer) => answer.length > MAX_FLASHCARD_SIDE_LENGTH)) {
    return `Each of the ${label} must be ${MAX_FLASHCARD_SIDE_LENGTH} characters or fewer.`;
  }
  return null;
}

export function parseFlashcardContent(formData: FormData) {
  return validateFlashcardContent({
    front: readText(formData, "front"),
    back: readText(formData, "back"),
    acceptedAnswers: readText(formData, "acceptedAnswers").split("\n"),
    wrongAnswers: readText(formData, "wrongAnswers").split("\n"),
    explanation: readText(formData, "explanation"),
  });
}

/** Skips empty and repeated answers. */
function cleanAnswers(answers: string[]) {
  return [...new Set(answers.map((answer) => answer.trim()).filter(Boolean))];
}

/** Tidies up and checks an item, typed in the editor or read from a file. */
export function validateFlashcardContent(
  input: Omit<FlashcardContent, "explanation"> & { explanation: string },
): Parsed<FlashcardContent> {
  const front = input.front.trim();
  const back = input.back.trim();

  if (
    !front ||
    !back ||
    front.length > MAX_FLASHCARD_SIDE_LENGTH ||
    back.length > MAX_FLASHCARD_SIDE_LENGTH
  ) {
    return {
      value: null,
      error: `Enter both the prompt and the answer (up to ${MAX_FLASHCARD_SIDE_LENGTH} characters each).`,
    };
  }

  // Letter case is kept, because it can matter: "Co" is not "CO".
  const acceptedAnswers = cleanAnswers(input.acceptedAnswers).filter(
    (answer) => answer !== back,
  );
  const wrongAnswers = cleanAnswers(input.wrongAnswers);
  const explanation = input.explanation.trim().replaceAll("\r\n", "\n");

  const error =
    answersError("other correct answers", acceptedAnswers) ??
    answersError("wrong answers", wrongAnswers);
  if (error) {
    return { value: null, error };
  }

  const conflict = wrongAnswers.find(
    (answer) => answer === back || acceptedAnswers.includes(answer),
  );
  if (conflict !== undefined) {
    return {
      value: null,
      error: `“${conflict}” cannot be both a correct and a wrong answer.`,
    };
  }
  if (explanation.length > MAX_EXPLANATION_LENGTH) {
    return {
      value: null,
      error: `The explanation must be ${MAX_EXPLANATION_LENGTH} characters or fewer.`,
    };
  }

  return {
    value: {
      front,
      back,
      acceptedAnswers,
      wrongAnswers,
      explanation: explanation || null,
    },
    error: null,
  };
}
