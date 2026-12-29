export const MAX_SET_TITLE_LENGTH = 120;
export const MAX_SET_DESCRIPTION_LENGTH = 1000;
export const MAX_FLASHCARD_SIDE_LENGTH = 500;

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

export function parseFlashcardSides(
  formData: FormData,
): Parsed<{ front: string; back: string }> {
  const front = readText(formData, "front");
  const back = readText(formData, "back");

  if (
    !front ||
    !back ||
    front.length > MAX_FLASHCARD_SIDE_LENGTH ||
    back.length > MAX_FLASHCARD_SIDE_LENGTH
  ) {
    return {
      value: null,
      error: `Enter both sides of the flashcard (up to ${MAX_FLASHCARD_SIDE_LENGTH} characters each).`,
    };
  }

  return { value: { front, back }, error: null };
}
