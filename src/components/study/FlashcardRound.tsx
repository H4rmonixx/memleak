"use client";

import { Fragment, useState, type MouseEvent } from "react";
import { Check, X } from "lucide-react";
import { Credit } from "@/components/study/Credit";
import { Flashcard } from "@/components/study/Flashcard";
import {
  isSecondClick,
  RoundProgress,
  STUDY_ACTION_STYLES,
  StudyPanel,
} from "@/components/study/StudyPanel";
import type { NormalSessionState, StudyQuestion } from "@/components/study/types";
import { Button } from "@/components/ui/Button";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import { otherSide, SIDE_LABELS } from "@/lib/study/games";

/** A flashcard in a round: the user says whether they knew the answer. */
export function FlashcardRound({
  round,
  question,
  pending,
  error,
  onAnswer,
}: {
  round: NonNullable<NormalSessionState["round"]>;
  question: Extract<StudyQuestion, { game: "flashcards" }>;
  pending: boolean;
  error: string | null;
  onAnswer: (isCorrect: boolean) => void;
}) {
  const [showAnswer, setShowAnswer] = useState(false);

  function answer(isCorrect: boolean) {
    if (showAnswer && !pending) {
      onAnswer(isCorrect);
    }
  }

  function handleAnswerClick(event: MouseEvent, isCorrect: boolean) {
    if (!isSecondClick(event)) {
      answer(isCorrect);
    }
  }

  useStudyShortcuts({
    " ": () => setShowAnswer((visible) => !visible),
    ArrowLeft: () => answer(false),
    ArrowRight: () => answer(true),
  });

  return (
    <StudyPanel
      header={
        <RoundProgress
          label={`Round ${round.number}`}
          value={round.answeredCount}
          total={round.totalCount}
        />
      }
      cardsBelow={round.totalCount - round.answeredCount - 1}
      error={error}
      actions={
        showAnswer ? (
          <Fragment key="answers">
            <Button
              variant="dangerOutline"
              disabled={pending}
              onClick={(event) => handleAnswerClick(event, false)}
              className={STUDY_ACTION_STYLES}
            >
              <X aria-hidden="true" className="size-4" />
              Don’t know
            </Button>
            <Button
              disabled={pending}
              onClick={(event) => handleAnswerClick(event, true)}
              className={STUDY_ACTION_STYLES}
            >
              <Check aria-hidden="true" className="size-4" />I know it
            </Button>
          </Fragment>
        ) : (
          <Button
            // Keys keep "Don’t know" from taking over this button's focus.
            key="show"
            onClick={() => setShowAnswer(true)}
            className={STUDY_ACTION_STYLES}
          >
            Show {SIDE_LABELS[otherSide(question.side)].toLowerCase()}
          </Button>
        )
      }
    >
      <Flashcard
        card={question.card}
        question={question.side}
        showAnswer={showAnswer}
        onToggle={() => setShowAnswer((visible) => !visible)}
        detail={<Credit value={question.credit} />}
      />
    </StudyPanel>
  );
}
