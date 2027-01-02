import "server-only";

import type { AnswerFeedback, GameQuestion } from "@/components/study/types";
import { otherSide, type Game, type Side } from "@/lib/study/games";
import { buildAnswerKey, buildChoices } from "@/lib/study/question";
import { checkTypedAnswer } from "@/lib/study/typed-answer";
import { db } from "@/prisma/db";

/** An item with everything needed to ask about it and to check the answer. */
export async function loadQuestionItem({
  studySetId,
  flashcardId,
  game,
  side,
  choicesSeed,
}: {
  studySetId: number;
  flashcardId: number;
  game: Game;
  /** The side shown as the question. */
  side: Side;
  /** The same seed gives the same choices. */
  choicesSeed: string;
}) {
  const [item, setItems] = await Promise.all([
    db.orm.public.Flashcard
      .where({ id: flashcardId, studySetId })
      .select(
        "id",
        "front",
        "back",
        "acceptedAnswers",
        "wrongAnswers",
        "explanation",
        "position",
      )
      .include("images", (images) =>
        images.select("id", "side", "width", "height"),
      )
      .first(),
    game === "flashcards"
      ? []
      : db.orm.public.Flashcard
          .where({ studySetId })
          .select("id", "front", "back")
          .orderBy((flashcard) => flashcard.id.asc())
          .all(),
  ]);
  if (!item) {
    return null;
  }

  const key = buildAnswerKey(item, side, setItems);
  return { item, side, key, choices: buildChoices(key, choicesSeed) };
}

type QuestionItem = NonNullable<Awaited<ReturnType<typeof loadQuestionItem>>>;

function findImage({ item }: QuestionItem, side: Side) {
  return item.images.find((image) => image.side === side) ?? null;
}

export function toQuestion(loaded: QuestionItem, game: Game): GameQuestion {
  const { item, side, choices } = loaded;
  const base = { flashcardId: item.id, side };

  if (game === "flashcards") {
    const { id, front, back, explanation, position, images } = item;
    return {
      ...base,
      game,
      card: { id, front, back, explanation, position, images },
    };
  }
  return {
    ...base,
    game,
    text: item[side],
    image: findImage(loaded, side),
    choices: game === "multiple_choice" ? choices : [],
  };
}

/** False when the chosen answer is not one of the current choices. */
export function canAnswer(
  { choices }: QuestionItem,
  game: Exclude<Game, "flashcards">,
  answer: string | null,
) {
  return (
    game !== "multiple_choice" || answer === null || choices.includes(answer)
  );
}

/** Checks an answer in a quiz; null means "Don’t know". */
export function checkAnswer(
  loaded: QuestionItem,
  game: Exclude<Game, "flashcards">,
  answer: string | null,
): Omit<AnswerFeedback, "isSaved"> {
  const { item, side, key } = loaded;
  const result =
    game === "multiple_choice"
      ? {
          verdict:
            answer === key.correct[0] ? ("correct" as const) : ("wrong" as const),
          expected: key.correct[0]!,
        }
      : checkTypedAnswer(answer ?? "", {
          correct: key.correct,
          incorrect: [...key.wrong, ...key.others],
        });

  return {
    ...result,
    answer,
    explanation: item.explanation,
    image: findImage(loaded, otherSide(side)),
  };
}
