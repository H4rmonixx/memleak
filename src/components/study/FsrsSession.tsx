"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { Undo2 } from "lucide-react";
import {
  checkFsrsAnswerAction,
  extendTodayAction,
  rateCardAction,
  refreshFsrsSessionAction,
  undoRatingAction,
  type FsrsSessionResult,
} from "@/app/actions/fsrs-session";
import { BackToDashboardLink } from "@/components/study/BackToDashboardLink";
import { Flashcard } from "@/components/study/Flashcard";
import { FsrsCounts } from "@/components/study/FsrsCounts";
import { QuizCard } from "@/components/study/QuizCard";
import { RatingButtons } from "@/components/study/RatingButtons";
import {
  EmptyStudySetMessage,
  NotEnoughChoicesMessage,
  SessionClosedMessage,
  StudyMessage,
} from "@/components/study/StudyMessage";
import {
  isSecondClick,
  STUDY_ACTION_STYLES,
  StudyPanel,
} from "@/components/study/StudyPanel";
import type {
  AnswerFeedback,
  FsrsQuestion,
  FsrsSessionState,
  SessionClosedReason,
} from "@/components/study/types";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { hasOpenLayer } from "@/hooks/useEscapeKey";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import { countNoun } from "@/lib/countNoun";
import type { Rating } from "@/lib/study/fsrs/memory";
import { otherSide, SIDE_LABELS, type Play } from "@/lib/study/games";

export function FsrsSession({
  sessionId,
  play,
  savedState,
  flashcardsPath,
}: {
  sessionId: number;
  play: Play;
  /** The state in the database when the page was rendered. */
  savedState: FsrsSessionState;
  /** The same session with flashcards. */
  flashcardsPath: string;
}) {
  const [state, setState] = useState(savedState);
  const [lastSavedState, setLastSavedState] = useState(savedState);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [leech, setLeech] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState<SessionClosedReason | null>(null);
  // Counts the changes, so that an undone card starts anew.
  const [version, setVersion] = useState(0);
  const [pending, startTransition] = useTransition();
  const shownAt = useRef(0);

  // Next.js can keep this page after leaving it, so a newer state from the
  // server replaces the kept one.
  if (savedState !== lastSavedState) {
    setLastSavedState(savedState);
    setState(savedState);
    setFeedback(null);
    setClosed(null);
    setVersion(version + 1);
  }

  useEffect(() => {
    shownAt.current = performance.now();
  }, [version]);

  function run(
    action: () => Promise<FsrsSessionResult>,
    onSuccess?: (becameLeech: boolean) => void,
  ) {
    if (pending) {
      return;
    }
    startTransition(async () => {
      let result: FsrsSessionResult;
      try {
        result = await action();
      } catch {
        result = {
          error: "This could not be saved. Check your connection and try again.",
        };
      }
      startTransition(() => {
        setError(result.error);
        if (result.closed) {
          setClosed(result.closed);
        } else if (result.error === null) {
          if (result.state) {
            setState(result.state);
            setVersion((version) => version + 1);
          }
          setFeedback(result.feedback ?? null);
          onSuccess?.(result.becameLeech ?? false);
        }
      });
    });
  }

  const { status, current: question, undoableAttemptId } = state;

  function undo() {
    if (undoableAttemptId !== null) {
      run(
        () => undoRatingAction(sessionId, play, undoableAttemptId),
        () => setLeech(null),
      );
    }
  }
  useUndoShortcut(undo);

  if (closed) {
    return <SessionClosedMessage reason={closed} />;
  }
  if (status === "empty") {
    return <EmptyStudySetMessage backLink={<BackToDashboardLink />} />;
  }

  const undoButton = undoableAttemptId !== null && (
    <Button variant="ghost" size="xs" disabled={pending} onClick={undo}>
      <Undo2 aria-hidden="true" className="size-4" />
      Undo
    </Button>
  );
  const leechNote = leech !== null && (
    <Alert variant="info" className="mb-4">
      You keep forgetting “{leech}”. Try to add a hint, a photo or an example to
      it.
    </Alert>
  );

  if (!question) {
    return (
      <>
        {leechNote}
        <DoneForNow
          state={state}
          pending={pending}
          error={error}
          undoButton={undoButton}
          onExtend={() => run(() => extendTodayAction(sessionId, play))}
          onRefresh={() => run(() => refreshFsrsSessionAction(sessionId, play))}
        />
      </>
    );
  }

  if (question.game === "multiple_choice" && question.choices.length < 2) {
    return (
      <NotEnoughChoicesMessage
        text={question.text}
        flashcardsPath={flashcardsPath}
      />
    );
  }

  const { counts } = state;
  const { flashcardId, side, repetitions, kind } = question;
  const card = { flashcardId, side, repetitions };
  const text =
    question.game === "flashcards" ? question.card[side] : question.text;
  const view = {
    pending,
    error,
    cardsBelow: counts.new + counts.learning + counts.review - 1,
    header: (
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-semibold">
        <h2 className="sr-only">Today’s reviews</h2>
        <FsrsCounts
          counts={counts}
          current={kind === "interday" ? "learning" : kind}
        />
        {undoButton}
      </div>
    ),
    detail: question.isLeech && (
      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
        Hard item
      </span>
    ),
  };

  function rate(rating: Rating) {
    const responseTimeMs = Math.round(performance.now() - shownAt.current);
    run(
      () => rateCardAction(sessionId, play, card, rating, responseTimeMs),
      (becameLeech) => setLeech(becameLeech ? text : null),
    );
  }

  return (
    <>
      {leechNote}
      {question.game === "flashcards" ? (
        <FsrsFlashcard
          key={version}
          question={question}
          onRate={rate}
          {...view}
        />
      ) : (
        <QuizCard
          key={version}
          question={question}
          feedback={feedback}
          onAnswer={(answer) =>
            run(() => checkFsrsAnswerAction(sessionId, play, card, answer))
          }
          // The rating buttons have their own.
          resultShortcuts={{}}
          resultActions={
            <RatingButtons
              intervals={question.intervals}
              suggested={feedback?.verdict === "wrong" ? "again" : "good"}
              pending={pending}
              onRate={rate}
            />
          }
          {...view}
        />
      )}
    </>
  );
}

/** Ctrl+Z or Cmd+Z; while typing it takes back the typed text instead. */
function useUndoShortcut(undo: () => void) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { target } = event;
    const isTyping =
      (target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement) &&
      target.value !== "";
    if (
      event.key.toLowerCase() === "z" &&
      (event.ctrlKey || event.metaKey) &&
      !event.shiftKey &&
      !event.altKey &&
      !event.repeat &&
      !isTyping &&
      !hasOpenLayer()
    ) {
      event.preventDefault();
      undo();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
}

function FsrsFlashcard({
  question,
  pending,
  error,
  header,
  detail,
  cardsBelow,
  onRate,
}: {
  question: Extract<FsrsQuestion, { game: "flashcards" }>;
  pending: boolean;
  error: string | null;
  header: ReactNode;
  detail: ReactNode;
  cardsBelow: number;
  onRate: (rating: Rating) => void;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  const show = () => setShowAnswer(true);

  // With the answer visible, the same keys choose a rating.
  useStudyShortcuts(showAnswer ? {} : { " ": show, Enter: show });

  return (
    <StudyPanel
      header={header}
      cardsBelow={cardsBelow}
      error={error}
      actions={
        showAnswer ? (
          <RatingButtons
            intervals={question.intervals}
            suggested="good"
            pending={pending}
            onRate={onRate}
          />
        ) : (
          <Button
            onClick={(event) => {
              if (!isSecondClick(event)) {
                show();
              }
            }}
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
        detail={detail}
      />
    </StudyPanel>
  );
}

function DoneForNow({
  state,
  pending,
  error,
  undoButton,
  onExtend,
  onRefresh,
}: {
  state: FsrsSessionState;
  pending: boolean;
  error: string | null;
  undoButton: ReactNode;
  onExtend: () => void;
  onRefresh: () => void;
}) {
  const { extension, waitSeconds, studiedToday } = state;

  return (
    <StudyMessage
      title={waitSeconds === null ? "Done for today!" : "Time for a break"}
      actions={
        <>
          {extension && (
            <Button
              disabled={pending}
              onClick={(event) => {
                if (!isSecondClick(event)) {
                  onExtend();
                }
              }}
              className="min-h-12"
            >
              {pending ? "Please wait…" : extensionLabel(extension)}
            </Button>
          )}
          <BackToDashboardLink variant={extension ? "secondary" : "primary"} />
        </>
      }
    >
      {waitSeconds === null ? (
        <p>
          {extension
            ? "You have reached today’s limit. You can raise it for today only."
            : "You have finished everything planned for today in this session."}
        </p>
      ) : (
        <Countdown
          // Each new state counts from the start.
          key={`${studiedToday}-${waitSeconds}`}
          seconds={waitSeconds}
          onEnd={onRefresh}
        />
      )}
      {studiedToday > 0 && (
        <p className="mt-2 text-sm">
          Studied today: {studiedToday}{" "}
          {countNoun(studiedToday, "item", "items")}
        </p>
      )}
      {undoButton && <div className="mt-4">{undoButton}</div>}
      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}
    </StudyMessage>
  );
}

function extensionLabel({ new: newCount, review }: { new: number; review: number }) {
  const parts = [
    newCount > 0 && `${newCount} new ${countNoun(newCount, "item", "items")}`,
    review > 0 && `${review} ${countNoun(review, "review", "reviews")}`,
  ].filter(Boolean);
  return `Study ${parts.join(" and ")} more today`;
}

/** Tells when the next learning item comes back, and then shows it. */
function Countdown({
  seconds,
  onEnd,
}: {
  seconds: number;
  onEnd: () => void;
}) {
  const [left, setLeft] = useState(seconds);
  const handleEnd = useEffectEvent(onEnd);

  useEffect(() => {
    const endsAt = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      setLeft(Math.max(left, 0));
      if (left <= 0) {
        clearInterval(timer);
        handleEnd();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const minutes = Math.ceil(left / 60);
  const hours = Math.round(minutes / 60);
  return (
    <p>
      The next item comes back in{" "}
      {minutes < 60
        ? `${minutes} ${countNoun(minutes, "minute", "minutes")}`
        : `${hours} ${countNoun(hours, "hour", "hours")}`}
      . It will show up here by itself.
    </p>
  );
}
