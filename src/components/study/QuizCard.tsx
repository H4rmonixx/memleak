"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { CardContent } from "@/components/study/CardContent";
import { ChoiceList } from "@/components/study/ChoiceList";
import { FlashcardThumbnail } from "@/components/dashboard/FlashcardThumbnail";
import {
  isSecondClick,
  STUDY_ACTION_STYLES,
  StudyPanel,
} from "@/components/study/StudyPanel";
import { TypedResult } from "@/components/study/TypedResult";
import type { AnswerFeedback, GameQuestion } from "@/components/study/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import { otherSide, SIDE_LABELS } from "@/lib/study/games";
import { MAX_FLASHCARD_SIDE_LENGTH } from "@/lib/study/study-set-validation";

const FORM_ID = "typed-answer";
const LETTERS = ["a", "b", "c", "d"];

export type QuizQuestion = Exclude<GameQuestion, { game: "flashcards" }>;

/** A question with an answer to choose or to type, and then its result. */
export function QuizCard({
  question,
  feedback,
  pending,
  error,
  header,
  detail,
  cardsBelow,
  resultActions,
  resultShortcuts,
  onAnswer,
}: {
  question: QuizQuestion;
  /** Null until answered. */
  feedback: AnswerFeedback | null;
  pending: boolean;
  error: string | null;
  header: ReactNode;
  /** Shown in the top right corner. */
  detail?: ReactNode;
  cardsBelow: number;
  /** What can be done once the result is shown. */
  resultActions: ReactNode;
  resultShortcuts: Record<string, () => void>;
  /** Null for "Don’t know". */
  onAnswer: (answer: string | null) => void;
}) {
  const [typed, setTyped] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const isAnswered = feedback !== null;
  const isTyped = question.game === "type_answer";
  const answerLabel = SIDE_LABELS[otherSide(question.side)].toLowerCase();

  // Under a tall photo, the right answer could be out of view.
  useEffect(() => {
    if (isAnswered) {
      resultRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isAnswered]);

  function answer(value: string | null) {
    if (!feedback && !pending) {
      onAnswer(value);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (typed.trim()) {
      answer(typed);
    }
  }

  useStudyShortcuts(
    feedback
      ? resultShortcuts
      : Object.fromEntries(
          question.choices.flatMap((choice, index) => [
            [LETTERS[index]!, () => answer(choice)],
            [String(index + 1), () => answer(choice)],
          ]),
        ),
  );

  return (
    <StudyPanel
      header={header}
      cardsBelow={cardsBelow}
      error={error}
      // They must not hide that there are more answers to choose from.
      stickyActions={isTyped || feedback !== null}
      actions={
        feedback ? (
          resultActions
        ) : (
          <>
            <Button
              key="unknown"
              variant="dangerOutline"
              disabled={pending}
              onClick={(event) => {
                if (!isSecondClick(event)) {
                  answer(null);
                }
              }}
              className={STUDY_ACTION_STYLES}
            >
              Don’t know
            </Button>
            {isTyped && (
              <Button
                key="check"
                type="submit"
                form={FORM_ID}
                disabled={pending || !typed.trim()}
                className={STUDY_ACTION_STYLES}
              >
                Check
              </Button>
            )}
          </>
        )
      }
    >
      <div className="p-4 sm:p-8 sm:pb-4">
        <div className="flex min-h-5 items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-500">
            {SIDE_LABELS[question.side]}
          </span>
          {detail}
        </div>
        <div className="flex min-h-24 items-center justify-center py-4 sm:min-h-[min(20vh,11rem)] sm:py-6">
          <CardContent text={question.text} image={question.image} />
        </div>

        {/* The margin is for the actions, which stay in view. */}
        <div ref={resultRef} className="scroll-mb-28">
          {!isTyped && (
            <ChoiceList
              choices={question.choices}
              feedback={feedback}
              disabled={pending}
              onChoose={answer}
            />
          )}
          <div aria-live="polite">
            {feedback &&
              (isTyped ? (
                <TypedResult feedback={feedback} />
              ) : (
                <p className="sr-only">
                  {feedback.verdict === "wrong"
                    ? `Wrong. The right answer is: ${feedback.expected}`
                    : "Correct!"}
                </p>
              ))}
          </div>
        </div>
        {isTyped && !feedback && (
          <form
            id={FORM_ID}
            onSubmit={handleSubmit}
            className="mx-auto max-w-xl"
          >
            <Input
              aria-label={`Type the ${answerLabel}`}
              placeholder={`Type the ${answerLabel}…`}
              value={typed}
              // Disabling it would close the keyboard on a phone.
              readOnly={pending}
              onChange={(event) => setTyped(event.target.value)}
              maxLength={MAX_FLASHCARD_SIDE_LENGTH}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              className="min-h-12 text-center text-lg"
            />
          </form>
        )}

        {feedback && <AnswerDetails feedback={feedback} />}
      </div>
    </StudyPanel>
  );
}

/** The explanation and the photo of the answer. */
function AnswerDetails({ feedback }: { feedback: AnswerFeedback }) {
  const [isPhotoMissing, setIsPhotoMissing] = useState(false);
  const { explanation, image, expected } = feedback;
  const showPhoto = image !== null && !isPhotoMissing;

  if (!explanation && !showPhoto) {
    return null;
  }
  return (
    <div className="mt-5 flex flex-col items-center justify-center gap-5 sm:flex-row">
      {showPhoto && (
        <FlashcardThumbnail
          image={image}
          text={expected}
          size="large"
          onError={() => setIsPhotoMissing(true)}
        />
      )}
      {explanation && (
        <p className="max-w-xl text-sm leading-6 whitespace-pre-line wrap-anywhere text-slate-600">
          {explanation}
        </p>
      )}
    </div>
  );
}
