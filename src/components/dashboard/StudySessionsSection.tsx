"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import {
  cancelStudySessionAction,
  type CancelStudySessionState,
  createStudySessionAction,
  type CreateStudySessionState,
} from "@/app/actions/study-sessions";
import { DropdownButton } from "@/components/DropdownButton";
import { CreateFsrsSessionModal } from "@/components/dashboard/CreateFsrsSessionModal";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { Select } from "@/components/Select";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { StudyStatistics } from "@/components/dashboard/StudyStatistics";
import { countNoun } from "@/components/dashboard/countNoun";
import type { DashboardStudySession } from "@/components/dashboard/types";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { FsrsSessionSettings } from "@/lib/study/fsrs-settings";
import {
  DIRECTIONS,
  GAMES,
  type Direction,
  type Game,
  type Play,
} from "@/lib/study/games";
import { readLastPlay, saveLastPlay } from "@/lib/study/lastPlay";

const GAME_OPTIONS = (Object.keys(GAMES) as Game[]).map((value) => ({
  value,
  label: GAMES[value].label,
}));
const DIRECTION_OPTIONS = (Object.keys(DIRECTIONS) as Direction[]).map(
  (value) => ({ value, label: DIRECTIONS[value] }),
);

const initialActionState: CreateStudySessionState = {
  error: null,
  studySetId: null,
};

const initialCancelState: CancelStudySessionState = { error: null };

export function StudySessionsSection({
  studySetId,
  flashcardCount,
  sessions,
  fsrsDefaults,
  onPlaySession,
}: {
  studySetId: number;
  flashcardCount: number;
  sessions: DashboardStudySession[];
  fsrsDefaults: FsrsSessionSettings;
  onPlaySession: (session: DashboardStudySession, play: Play) => void;
}) {
  // Read while rendering: the section only appears in an opened modal.
  const [lastPlay, setLastPlay] = useState(readLastPlay);
  const [actionState, formAction, pending] = useActionState(
    createStudySessionAction,
    initialActionState,
  );
  const [fsrsModalOpen, setFsrsModalOpen] = useState(false);
  const [fsrsFormError, setFsrsFormError] = useState<string | null>(null);
  async function createFsrsSession(
    previousState: CreateStudySessionState,
    formData: FormData,
  ) {
    const result = await createStudySessionAction(previousState, formData);
    if (result.studySetId === studySetId) {
      if (result.error === null) {
        setFsrsModalOpen(false);
        setFsrsFormError(null);
      } else {
        setFsrsFormError(result.error);
      }
    }
    return result;
  }
  const [fsrsActionState, fsrsFormAction, fsrsPending] = useActionState(
    createFsrsSession,
    initialActionState,
  );
  const activeSessions = sessions.filter((session) => !session.endedAt);
  const endedSessions = sessions.filter((session) => Boolean(session.endedAt));
  const sessionTabs: TabbedSectionTab[] = [
    {
      id: "active",
      label: "Active",
      content: (
        <StudySessionList
          sessions={activeSessions}
          flashcardCount={flashcardCount}
          emptyMessage="No active study sessions."
          lastPlay={lastPlay}
          onPlaySession={(session, play) => {
            // Sessions with only one game do not change the chosen one.
            const chosen =
              session.mode === "normal"
                ? play
                : { ...lastPlay, direction: play.direction };
            saveLastPlay(chosen);
            setLastPlay(chosen);
            onPlaySession(session, play);
          }}
        />
      ),
    },
    {
      id: "ended",
      label: "History",
      content: (
        <StudySessionList
          sessions={endedSessions}
          flashcardCount={flashcardCount}
          emptyMessage="No ended study sessions."
        />
      ),
    },
    {
      id: "statistics",
      label: "Statistics",
      content: (
        <StudyStatistics studySetId={studySetId} refreshKey={sessions} />
      ),
    },
  ];
  const sessionActionItems = [
    {
      id: "normal",
      label: "Normal mode",
      action: formAction,
      fields: [
        { name: "studySetId", value: String(studySetId) },
        { name: "mode", value: "normal" },
      ],
    },
    {
      id: "fsrs",
      label: "FSRS reviews",
      onSelect: () => {
        setFsrsFormError(null);
        setFsrsModalOpen(true);
      },
    },
  ];

  return (
    <section aria-labelledby="study-sessions-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h3
            id="study-sessions-title"
            className="text-lg font-semibold text-slate-900"
          >
            Study sessions
          </h3>
          <span className="text-sm text-slate-500">
            {sessions.length}{" "}
            {countNoun(sessions.length, "session", "sessions")}
          </span>
        </div>

        <DropdownButton
          label={<Plus className="size-5" />}
          ariaLabel="Start a new session"
          items={sessionActionItems}
          buttonClassName="size-9 justify-center rounded-md bg-violet-600 text-white transition hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          menuClassName="absolute right-0 z-10 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
          itemClassName="rounded-none px-4 py-2.5 text-slate-800 hover:bg-violet-50"
          showChevron={false}
        />
      </div>

      {actionState.error && actionState.studySetId === studySetId && (
        <Alert variant="error" className="mb-3">
          {actionState.error}
        </Alert>
      )}

      {actionState.studySetId === studySetId && actionState.error === null && (
        <Alert variant="success" className="mb-3">
          Study session started.
        </Alert>
      )}

      {fsrsActionState.studySetId === studySetId &&
        fsrsActionState.error === null && (
          <Alert variant="success" className="mb-3">
            FSRS session started.
          </Alert>
        )}

      {pending && (
        <p role="status" className="mb-3 text-sm text-slate-500">
          Starting session…
        </p>
      )}

      <TabbedSection
        id={`study-sessions-${studySetId}`}
        ariaLabel="Filter study sessions"
        tabs={sessionTabs}
        defaultTabId="active"
        appearance="underline"
        lazy
      />
      {fsrsModalOpen && (
        <CreateFsrsSessionModal
          studySetId={studySetId}
          settings={fsrsDefaults}
          action={fsrsFormAction}
          pending={fsrsPending}
          error={fsrsFormError}
          onClose={() => {
            setFsrsFormError(null);
            setFsrsModalOpen(false);
          }}
        />
      )}
    </section>
  );
}

function StudySessionList({
  sessions,
  flashcardCount,
  emptyMessage,
  lastPlay,
  onPlaySession,
}: {
  sessions: DashboardStudySession[];
  flashcardCount: number;
  emptyMessage: string;
  lastPlay?: Play;
  onPlaySession?: (session: DashboardStudySession, play: Play) => void;
}) {
  if (sessions.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="max-h-72 overflow-y-auto overscroll-contain pr-1">
      <ul className="space-y-2">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-slate-200 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-medium text-slate-900">
                {session.mode === "normal" ? "Normal mode" : "FSRS reviews"}
              </p>
              <p className="mt-1 text-slate-500">
                Started: {session.startedAt}
                {session.endedAt ? ` · Ended: ${session.endedAt}` : ""}
              </p>
              {!session.endedAt && session.learnedCount !== null && (
                <p className="mt-1 font-medium text-violet-700">
                  {session.learnedCount}/{flashcardCount} learned
                </p>
              )}
            </div>
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                session.endedAt
                  ? "bg-slate-100 text-slate-600"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {session.cancelledAt
                ? "Canceled"
                : session.endedAt
                  ? "Completed"
                  : "In progress"}
            </span>
            {!session.endedAt && lastPlay && onPlaySession && (
              <ActiveSessionActions
                session={session}
                lastPlay={lastPlay}
                onPlay={(play) => onPlaySession(session, play)}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActiveSessionActions({
  session,
  lastPlay,
  onPlay,
}: {
  session: DashboardStudySession;
  lastPlay: Play;
  onPlay: (play: Play) => void;
}) {
  const sessionId = session.id;
  const [selected, setSelected] = useState<Partial<Play>>({});
  // The quizzes only work in the normal mode for now.
  const hasGames = session.mode === "normal";
  const play: Play = {
    game: hasGames ? (selected.game ?? lastPlay.game) : "flashcards",
    direction: selected.direction ?? lastPlay.direction,
  };
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false);
  const [cancelState, cancelAction, cancelPending] = useActionState(
    async (previousState: CancelStudySessionState, formData: FormData) => {
      const result = await cancelStudySessionAction(previousState, formData);
      if (!result.error) {
        setShowCancelConfirmation(false);
      }
      return result;
    },
    initialCancelState,
  );

  return (
    <div className="flex w-full flex-wrap items-center gap-2 pt-2">
      <Select
        ariaLabel={`Game for session ${sessionId}`}
        value={play.game}
        options={hasGames ? GAME_OPTIONS : GAME_OPTIONS.slice(0, 1)}
        onChange={(game) => setSelected((selected) => ({ ...selected, game }))}
        className="w-full sm:w-44"
      />
      <Select
        ariaLabel={`Direction for session ${sessionId}`}
        value={play.direction}
        options={DIRECTION_OPTIONS}
        onChange={(direction) =>
          setSelected((selected) => ({ ...selected, direction }))
        }
        className="w-full sm:mr-auto sm:w-48"
      />
      <Button size="sm" onClick={() => onPlay(play)}>
        Play
      </Button>
      <form action={cancelAction} className="inline-flex">
        <input type="hidden" name="sessionId" value={sessionId} />
        <Button
          variant="dangerOutline"
          size="sm"
          onClick={() => setShowCancelConfirmation(true)}
          disabled={cancelPending}
        >
          {cancelPending ? "Canceling…" : "Cancel"}
        </Button>
        {showCancelConfirmation && (
          <ConfirmationModal
            title="Cancel study session?"
            description="Are you sure you want to cancel this active study session? It will remain in history but will not count as completed."
            confirmLabel="Yes, cancel"
            cancelLabel="No, keep it"
            confirmButtonType="submit"
            isPending={cancelPending}
            error={cancelState.error}
            variant="danger"
            onCancel={() => setShowCancelConfirmation(false)}
          />
        )}
      </form>
      {cancelState.error && !showCancelConfirmation && (
        <p role="alert" className="w-full text-xs text-rose-700">
          {cancelState.error}
        </p>
      )}
    </div>
  );
}
