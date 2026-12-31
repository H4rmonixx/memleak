"use client";

import { Fragment, useState, useTransition, type MouseEvent } from "react";
import { Check, X } from "lucide-react";
import {
  answerCardAction,
  startRoundAction,
  type NormalSessionResult,
} from "@/app/actions/normal-session";
import { countNoun } from "@/components/dashboard/countNoun";
import { BackToDashboardLink } from "@/components/study/BackToDashboardLink";
import { Flashcard } from "@/components/study/Flashcard";
import {
  EmptyStudySetMessage,
  StudyMessage,
} from "@/components/study/StudyMessage";
import {
  STUDY_ACTION_STYLES,
  StudyPanel,
} from "@/components/study/StudyPanel";
import type {
  NormalSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import { REQUIRED_CREDIT } from "@/lib/study/normal-session";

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

export function NormalFlashcardSession({
  sessionId,
  savedState,
}: {
  sessionId: number;
  /** The state in the database when the page was rendered. */
  savedState: NormalSessionState;
}) {
  const [state, setState] = useState(savedState);
  const [lastSavedState, setLastSavedState] = useState(savedState);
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

  const { status, round, current } = state;

  if (status === "round" && round && current) {
    return (
      <Round
        // Every item starts with its prompt.
        key={`${round.id}-${current.card.id}`}
        round={round}
        current={current}
        pending={pending}
        error={error}
        onAnswer={(isCorrect) =>
          save(() =>
            answerCardAction(sessionId, {
              roundId: round.id,
              flashcardId: current.card.id,
              isCorrect,
            }),
          )
        }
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
      onStart={() => save(() => startRoundAction(sessionId))}
    />
  );
}

function Round({
  round,
  current,
  pending,
  error,
  onAnswer,
}: {
  round: NonNullable<NormalSessionState["round"]>;
  current: NonNullable<NormalSessionState["current"]>;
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

  // The answer buttons replace "Show answer" under the pointer, so the second
  // click of a double click must not count as an answer.
  function handleAnswerClick(event: MouseEvent, isCorrect: boolean) {
    if (event.detail <= 1) {
      answer(isCorrect);
    }
  }

  useStudyShortcuts({
    onSpace: () => setShowAnswer((visible) => !visible),
    onLeft: () => answer(false),
    onRight: () => answer(true),
  });

  return (
    <StudyPanel
      label={`Round ${round.number}`}
      value={round.answeredCount}
      total={round.totalCount}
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
            Show answer
          </Button>
        )
      }
    >
      <Flashcard
        card={current.card}
        showAnswer={showAnswer}
        onToggle={() => setShowAnswer((visible) => !visible)}
        detail={<Credit value={current.credit} />}
      />
    </StudyPanel>
  );
}

/** Dots: how close the item is to being learned. */
function Credit({ value }: { value: number }) {
  return (
    <div
      role="img"
      aria-label={`${value} of ${REQUIRED_CREDIT} points`}
      title={`${value} of ${REQUIRED_CREDIT} points`}
      className="flex w-fit gap-1.5"
    >
      {Array.from({ length: REQUIRED_CREDIT }, (_, index) => (
        <span
          key={index}
          className={`size-3 rounded-full border ${
            index < value
              ? "border-violet-600 bg-violet-600"
              : "border-slate-300 bg-white"
          }`}
        />
      ))}
    </div>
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
    onSpace: () => {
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
