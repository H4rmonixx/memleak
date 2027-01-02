"use client";

import { Credit } from "@/components/study/Credit";
import { QuizCard, type QuizQuestion } from "@/components/study/QuizCard";
import {
  isSecondClick,
  RoundProgress,
  STUDY_ACTION_STYLES,
} from "@/components/study/StudyPanel";
import type {
  AnswerFeedback,
  NormalSessionState,
} from "@/components/study/types";
import { Button } from "@/components/ui/Button";
import { nextCredit } from "@/lib/study/normal-session";

/** A quiz question in a round. */
export function QuizRound({
  round,
  question,
  feedback,
  pending,
  error,
  onAnswer,
  onNext,
  onAcceptAnswer,
}: {
  round: NonNullable<NormalSessionState["round"]>;
  question: QuizQuestion & { credit: number };
  /** Null until answered. */
  feedback: AnswerFeedback | null;
  pending: boolean;
  error: string | null;
  /** Null for "Don’t know". */
  onAnswer: (answer: string | null) => void;
  onNext: () => void;
  /** The user says that a wrong typed answer was right. */
  onAcceptAnswer: () => void;
}) {
  function next() {
    if (feedback && !pending) {
      onNext();
    }
  }

  return (
    <QuizCard
      question={question}
      feedback={feedback}
      pending={pending}
      error={error}
      header={
        <RoundProgress
          label={`Round ${round.number}`}
          value={round.answeredCount + (feedback ? 1 : 0)}
          total={round.totalCount}
        />
      }
      detail={
        <Credit
          value={
            feedback
              ? nextCredit(question.credit, feedback.verdict !== "wrong")
              : question.credit
          }
        />
      }
      cardsBelow={round.totalCount - round.answeredCount - 1}
      resultShortcuts={{ " ": next, Enter: next }}
      resultActions={
        <>
          {feedback && !feedback.isSaved && (
            <Button
              key="accept"
              variant="secondary"
              disabled={pending}
              onClick={(event) => {
                if (!isSecondClick(event)) {
                  onAcceptAnswer();
                }
              }}
              className={STUDY_ACTION_STYLES}
            >
              I was right
            </Button>
          )}
          <Button
            key="next"
            disabled={pending}
            onClick={(event) => {
              if (!isSecondClick(event)) {
                next();
              }
            }}
            className={STUDY_ACTION_STYLES}
          >
            Next
          </Button>
        </>
      }
      onAnswer={onAnswer}
    />
  );
}
