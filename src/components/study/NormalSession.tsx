"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  answerCardAction,
  answerQuestionAction,
  startRoundAction,
  type NormalSessionResult,
} from "@/app/actions/normal-session";
import { countNoun } from "@/components/dashboard/countNoun";
import { BackToDashboardLink } from "@/components/study/BackToDashboardLink";
import { FlashcardRound } from "@/components/study/FlashcardRound";
import { QuizRound } from "@/components/study/QuizRound";
import {
  EmptyStudySetMessage,
  StudyMessage,
} from "@/components/study/StudyMessage";
import type {
  AnswerFeedback,
  NormalSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import type { Play } from "@/lib/study/games";

const CLOSED_MESSAGES: Record<
  SessionClosedReason,
  { title: string; text: string }
> = {
  unavailable: {
    title: "This study set is no longer available",
    text: "It was deleted or is no longer shared with you.",
  },
  canceled: {
    title: "This session was canceled",
    text: "You can start a new one from the dashboard.",
  },
};

type RoundState = NonNullable<NormalSessionState["round"]>;
type Question = NonNullable<NormalSessionState["current"]>;

export function NormalSession({
  sessionId,
  play,
  savedState,
  flashcardsPath,
}: {
  sessionId: number;
  play: Play;
  /** The state in the database when the page was rendered. */
  savedState: NormalSessionState;
  /** The same session with flashcards. */
  flashcardsPath: string;
}) {
  const [state, setState] = useState(savedState);
  const [lastSavedState, setLastSavedState] = useState(savedState);
  // An answered quiz question stays with its result; `state` is then already
  // the next one.
  const [answered, setAnswered] = useState<{
    round: RoundState;
    question: Question;
    feedback: AnswerFeedback;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState<SessionClosedReason | null>(null);
  const [pending, startTransition] = useTransition();

  // Next.js can keep this page after leaving it, so a newer state from the
  // server replaces the kept one.
  if (savedState !== lastSavedState) {
    setLastSavedState(savedState);
    setState(savedState);
    setClosed(null);
  }

  function save(action: () => Promise<NormalSessionResult>) {
    if (pending) {
      return;
    }
    startTransition(async () => {
      let result: NormalSessionResult;
      try {
        result = await action();
      } catch {
        result = {
          state: null,
          error: "This could not be saved. Check your connection and try again.",
        };
      }
      startTransition(() => {
        setError(result.error);
        if (result.state) {
          setState(result.state);
          setAnswered(
            result.feedback && state.round && state.current
              ? {
                  round: state.round,
                  question: state.current,
                  feedback: result.feedback,
                }
              : null,
          );
        } else if ("closed" in result) {
          setClosed(result.closed);
        }
      });
    });
  }

  if (closed) {
    const { title, text } = CLOSED_MESSAGES[closed];
    return (
      <StudyMessage title={title} actions={<BackToDashboardLink />}>
        <p>{text}</p>
      </StudyMessage>
    );
  }

  const { status } = state;
  const { round, question } = answered ?? {
    round: state.round,
    question: state.current,
  };

  if (round && question) {
    // Every question starts anew.
    const key = `${round.id}-${question.flashcardId}`;
    const answerCard = (isCorrect: boolean) =>
      save(() =>
        answerCardAction(sessionId, play, {
          roundId: round.id,
          flashcardId: question.flashcardId,
          isCorrect,
        }),
      );

    if (question.game === "flashcards") {
      return (
        <FlashcardRound
          key={key}
          round={round}
          question={question}
          pending={pending}
          error={error}
          onAnswer={answerCard}
        />
      );
    }
    if (question.game === "multiple_choice" && question.choices.length < 2) {
      return (
        <StudyMessage
          title="Not enough answers to choose from"
          actions={
            <Link href={flashcardsPath} className={buttonStyles()}>
              Continue with flashcards
            </Link>
          }
        >
          <p>
            “{question.text}” has no wrong answers. They come from the item’s
            own list and from the other items in the set.
          </p>
        </StudyMessage>
      );
    }
    return (
      <QuizRound
        key={key}
        round={round}
        question={question}
        feedback={answered?.feedback ?? null}
        pending={pending}
        error={error}
        onAnswer={(answer) =>
          save(() =>
            answerQuestionAction(sessionId, play, {
              roundId: round.id,
              flashcardId: question.flashcardId,
              answer,
            }),
          )
        }
        onNext={() => {
          if (answered?.feedback.isSaved) {
            setAnswered(null);
          } else {
            answerCard(false);
          }
        }}
        onAcceptAnswer={() => answerCard(true)}
      />
    );
  }

  if (status === "empty") {
    return <EmptyStudySetMessage backLink={<BackToDashboardLink />} />;
  }

  return (
    <BetweenRounds
      state={state}
      pending={pending}
      error={error}
      onStart={() => save(() => startRoundAction(sessionId, play))}
    />
  );
}

function BetweenRounds({
  state,
  pending,
  error,
  onStart,
}: {
  state: NormalSessionState;
  pending: boolean;
  error: string | null;
  onStart: () => void;
}) {
  const { status, round, learnedCount, totalCount } = state;
  const remaining = totalCount - learnedCount;

  useStudyShortcuts({
    " ": () => {
      if (status !== "completed") {
        onStart();
      }
    },
  });

  const stats = (
    <dl className="mt-8 flex justify-center divide-x divide-slate-200">
      {round && round.totalCount > 0 && (
        <Stat
          label={`Known in round ${round.number}`}
          value={round.knownCount}
          total={round.totalCount}
        />
      )}
      <Stat label="Learned" value={learnedCount} total={totalCount} />
    </dl>
  );

  if (status === "completed") {
    return (
      <StudyMessage
        title="Session completed!"
        actions={<BackToDashboardLink />}
      >
        <p>
          You learned everything in this session
          {round &&
            ` in ${round.number} ${countNoun(round.number, "round", "rounds")}`}
          .
        </p>
        {stats}
      </StudyMessage>
    );
  }

  return (
    <StudyMessage
      title={round ? `Round ${round.number} finished` : "Ready to start?"}
      actions={
        <Button
          disabled={pending}
          onClick={onStart}
          className="min-h-12 min-w-48"
        >
          {pending
            ? "Please wait…"
            : remaining === 0
              ? "Finish session"
              : round
                ? "Start next round"
                : "Start round"}
        </Button>
      }
    >
      {remaining > 0 && (
        <p>
          {remaining} {countNoun(remaining, "item", "items")} in{" "}
          {round ? "the next round" : "this round"}
        </p>
      )}
      {stats}
      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}
    </StudyMessage>
  );
}

function Stat({
  label,
  value,
  total,
}: {
  label: string;
  value: number;
  total: number;
}) {
  return (
    <div className="flex flex-col-reverse px-6 sm:px-10">
      <dt className="mt-1 text-sm">{label}</dt>
      <dd className="text-3xl font-bold text-slate-950 tabular-nums">
        {value}
        <span className="text-lg font-semibold text-slate-400"> / {total}</span>
      </dd>
    </div>
  );
}
